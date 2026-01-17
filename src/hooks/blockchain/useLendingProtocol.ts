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
import { ethereumService } from '@/blockchain/ethereum/EthereumService';
import { solanaService } from '@/blockchain/solana/SolanaService';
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
      // This would fetch from the smart contract or API
      return {
        totalLiquidity: 0,
        totalBorrowed: 0,
        utilizationRate: 0,
        supplyApy: 3.5,
        borrowApr: 5.0,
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
      return {
        ...positions,
        totalSupplied: positions.supply.reduce((sum, p) => sum + p.supplyValueUsd, 0),
        totalBorrowed: positions.collateral.reduce((sum, p) => sum + p.borrowValueUsd, 0),
        netApy: 0, // Calculate based on positions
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

      // Depending on collateral type, connect to appropriate chain
      const { collateralAsset, collateralAmount, borrowAmount } = params;

      let tx: BlockchainTransaction;

      if (collateralAsset.chain === 'stacks') {
        // Native Stacks collateral
        tx = await stacksService.borrowUSDCx(
          wallets.stacks!,
          collateralAsset,
          collateralAmount,
          borrowAmount
        );
      } else if (collateralAsset.chain === 'ethereum') {
        // Ethereum cross-chain collateral
        if (!isConnected('ethereum')) {
          throw new Error('Ethereum wallet not connected');
        }

        const stacksRecipient = wallets.stacks!.address;

        if (collateralAsset.symbol === 'ETH') {
          tx = await ethereumService.depositETHCollateral(
            wallets.ethereum!,
            collateralAmount,
            stacksRecipient
          );
        } else {
          tx = await ethereumService.depositTokenCollateral(
            wallets.ethereum!,
            wallets.ethereum!.address as any, // Would be actual token address
            collateralAmount,
            stacksRecipient
          );
        }
      } else if (collateralAsset.chain === 'solana') {
        // Solana cross-chain collateral
        if (!isConnected('solana')) {
          throw new Error('Solana wallet not connected');
        }

        const stacksRecipient = wallets.stacks!.address;

        tx = await solanaService.depositSOLCollateral(
          wallets.solana!,
          collateralAmount,
          stacksRecipient
        );
      } else {
        throw new Error(`Unsupported collateral chain: ${collateralAsset.chain}`);
      }

      setPendingTransactions(prev => [...prev, tx]);
      return tx;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userPositions'] });
      queryClient.invalidateQueries({ queryKey: ['poolStats'] });
    },
  });

  // Repay USDCx
  const repayMutation = useMutation({
    mutationFn: async (params: {
      positionId: string;
      amount: number;
    }) => {
      if (!isConnected('stacks')) {
        throw new Error('Stacks wallet not connected');
      }

      const tx = await stacksService.repayUSDCx(
        wallets.stacks!,
        params.positionId,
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
    if (healthFactor === 0) return 'neutral';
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
