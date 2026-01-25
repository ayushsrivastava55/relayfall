/**
 * Lending Protocol Hook
 * Manages all lending protocol operations and state
 */

import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  CollateralAsset,
  CollateralPosition,
  SupplyPosition,
  BlockchainTransaction,
  UserPositions,
  LendingPoolStats,
} from '@/types';
import { COLLATERAL_ASSETS, APP_CONFIG } from '@/config';
import { priceOracleService } from '@/blockchain/services/PriceOracleService';
import { stacksService } from '@/blockchain/stacks/StacksService';
import { useWallets } from '@/store/WalletContext';

export function useLendingProtocol() {
  const queryClient = useQueryClient();
  const { wallets, isConnected } = useWallets();

  const [prices, setPrices] = useState<Map<string, number>>(new Map());
  const [pendingTransactions, setPendingTransactions] = useState<BlockchainTransaction[]>([]);

  // ============ Price Queries ============

  const { data: currentPrices } = useQuery({
    queryKey: ['prices'],
    queryFn: () => {
      const priceMap = new Map<string, number>();
      COLLATERAL_ASSETS.forEach(asset => {
        priceMap.set(asset.symbol, priceOracleService.getPrice(asset.symbol));
      });
      return priceMap;
    },
    refetchInterval: 3000, // Update every 3 seconds
  });

  useEffect(() => {
    if (currentPrices) {
      setPrices(currentPrices);
    }
  }, [currentPrices]);

  // ============ Pool Stats Query ============

  const { data: poolStats } = useQuery<LendingPoolStats>({
    queryKey: ['poolStats'],
    queryFn: async () => {
      const stats = await stacksService.getPoolStats();
      const toNumber = (value: unknown, divisor = 1) => {
        if (typeof value === 'bigint') return Number(value) / divisor;
        if (typeof value === 'number') return Number.isFinite(value) ? value / divisor : 0;
        if (typeof value === 'string') return Number(value) / divisor;
        return 0;
      };
      return {
        totalLiquidity: toNumber(stats.totalSupplied, 1_000_000),
        totalBorrowed: toNumber(stats.totalBorrowed, 1_000_000),
        utilizationRate: toNumber(stats.utilizationBps, 100),
        supplyApy: toNumber(stats.supplyApyBps, 100),
        borrowApr: toNumber(stats.borrowAprBps, 100),
        suppliersCount: 0,
        borrowersCount: 0,
      };
    },
    refetchInterval: 30000, // Update every 30 seconds
  });

  // ============ User Positions Query ============

  const { data: userPositions, refetch: refetchPositions } = useQuery<UserPositions>({
    queryKey: ['userPositions', wallets.stacks?.address],
    queryFn: async () => {
      if (!isConnected('stacks')) {
        return {
          collateral: [],
          supply: [],
          totalSupplied: 0,
          totalBorrowed: 0,
          netApy: 0,
        };
      }

      const positions = await stacksService.getUserPositions(wallets.stacks!);
      const totalSupplied = positions.supply.reduce((sum, p) => sum + p.supplyValueUsd, 0);
      const totalBorrowed = positions.collateral.reduce((sum, p) => sum + p.borrowValueUsd, 0);
      const supplyApy = poolStats?.supplyApy ?? 0;
      const borrowApr = poolStats?.borrowApr ?? 0;
      const netApy = totalSupplied + totalBorrowed > 0
        ? ((totalSupplied * supplyApy) - (totalBorrowed * borrowApr)) / (totalSupplied + totalBorrowed)
        : 0;
      return {
        ...positions,
        totalSupplied,
        totalBorrowed,
        netApy,
      };
    },
    enabled: isConnected('stacks'),
    refetchInterval: 15000, // Update every 15 seconds
  });

  // ============ Collateral Assets with Current Prices ============

  const collateralAssets: CollateralAsset[] = COLLATERAL_ASSETS.map(asset => ({
    ...asset,
    price: prices.get(asset.symbol) || asset.price,
  }));

  // ============ Mutations ============

  // Supply USDCx
  const supplyMutation = useMutation({
    mutationFn: async (amount: number) => {
      if (!isConnected('stacks')) {
        throw new Error('Stacks wallet not connected');
      }

      const tx = await stacksService.supplyUSDCx(wallets.stacks!, amount);
      setPendingTransactions(prev => [...prev, tx]);
      return tx;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userPositions'] });
      queryClient.invalidateQueries({ queryKey: ['poolStats'] });
    },
  });

  // Borrow USDCx
  const borrowMutation = useMutation({
    mutationFn: async (params: {
      collateralAsset: CollateralAsset;
      collateralAmount: number;
      borrowAmount: number;
    }) => {
      if (!isConnected('stacks')) {
        throw new Error('Stacks wallet not connected');
      }

      const { collateralAsset, collateralAmount, borrowAmount } = params;
      let tx: BlockchainTransaction;

      if (collateralAsset.symbol === 'STX') {
        // For STX: use combined deposit-and-borrow function (single atomic transaction)
        tx = await stacksService.depositSTXAndBorrow(
          wallets.stacks!,
          collateralAmount,
          borrowAmount
        );
      } else {
        // For other assets (BTC, ETH, SOL): use attestation-based borrow
        tx = await stacksService.borrowUSDCx(
          wallets.stacks!,
          collateralAsset,
          collateralAmount,
          borrowAmount
        );
      }

      setPendingTransactions(prev => [...prev, tx]);
      return tx;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userPositions'] });
      queryClient.invalidateQueries({ queryKey: ['poolStats'] });
      queryClient.invalidateQueries({ queryKey: ['stxCollateral'] });
    },
  });

  // Repay USDCx
  const repayMutation = useMutation({
    mutationFn: async (params: {
      amount: number;
    }) => {
      if (!isConnected('stacks')) {
        throw new Error('Stacks wallet not connected');
      }

      const tx = await stacksService.repayUSDCx(
        wallets.stacks!,
        params.amount
      );
      setPendingTransactions(prev => [...prev, tx]);
      return tx;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userPositions'] });
    },
  });

  // ============ Helper Functions ============

  /**
   * Calculate health factor
   */
  const calculateHealthFactor = useCallback((
    collateralSymbol: string,
    collateralAmount: number,
    borrowAmount: number
  ): number => {
    return priceOracleService.calculateHealthFactor(
      collateralSymbol,
      collateralAmount,
      borrowAmount
    );
  }, []);

  /**
   * Calculate max borrowable amount
   */
  const calculateMaxBorrow = useCallback((
    collateralSymbol: string,
    collateralAmount: number
  ): number => {
    return priceOracleService.calculateMaxBorrow(collateralSymbol, collateralAmount);
  }, []);

  /**
   * Calculate collateral value in USD
   */
  const calculateCollateralValue = useCallback((
    collateralSymbol: string,
    collateralAmount: number
  ): number => {
    return priceOracleService.calculateCollateralValue(collateralSymbol, collateralAmount);
  }, []);

  /**
   * Get health factor status
   */
  const getHealthFactorStatus = useCallback((healthFactor: number) => {
    if (healthFactor === Infinity || healthFactor === 0) return 'safe'; // No debt = safe
    if (healthFactor >= 2) return 'safe';
    if (healthFactor >= 1.5) return 'warning';
    return 'danger';
  }, []);

  /**
   * Format currency for display
   */
  const formatCurrency = useCallback((value: number, decimals = 2): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  }, []);

  return {
    // State
    prices,
    collateralAssets,
    poolStats,
    userPositions,
    pendingTransactions,

    // Mutations
    supplyMutation,
    borrowMutation,
    repayMutation,

    // Helper functions
    calculateHealthFactor,
    calculateMaxBorrow,
    calculateCollateralValue,
    getHealthFactorStatus,
    formatCurrency,

    // Utilities
    refetchPositions,
    isConnected,
  };
}
