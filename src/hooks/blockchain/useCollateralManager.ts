/**
 * Collateral Manager Hook
 * Manages cross-chain collateral deposits for borrowing USDCx
 * 
 * Supports:
 * - BTC collateral (via sBTC or attestations)
 * - ETH collateral (via bridge attestations)
 * - SOL collateral (via bridge attestations)
 * - STX collateral (native)
 */

import { useState, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useWallets } from '@/store/WalletContext';
import { priceOracleService } from '@/blockchain/services/PriceOracleService';
import { stacksService } from '@/blockchain/stacks/StacksService';
import { COLLATERAL_ASSETS, APP_CONFIG } from '@/config';
import type { CollateralAsset, CollateralPosition } from '@/types';

export interface CollateralDeposit {
  symbol: string;
  amount: number;
  amountUSD: number;
  txHash?: string;
  sourceChain: string;
  status: 'pending' | 'confirmed' | 'failed';
  timestamp: number;
}

export interface CollateralState {
  deposits: CollateralDeposit[];
  totalValueUSD: number;
  maxBorrowUSD: number;
  healthFactor: number;
}

export function useCollateralManager() {
  const queryClient = useQueryClient();
  const { wallets, isConnected } = useWallets();
  
  const [collateralState, setCollateralState] = useState<CollateralState>({
    deposits: [],
    totalValueUSD: 0,
    maxBorrowUSD: 0,
    healthFactor: 0,
  });

  // Get wallet addresses
  const stacksAddress = wallets.stacks?.address;
  const ethereumAddress = wallets.ethereum?.address;
  const solanaAddress = wallets.solana?.address;

  // Get collateral assets with current prices
  const { data: collateralAssets } = useQuery({
    queryKey: ['collateralAssets'],
    queryFn: () => {
      return priceOracleService.getAllCollateralAssetsWithPrices();
    },
    refetchInterval: 5000,
  });

  // Get user's collateral positions from contract
  const { data: userCollateral, refetch: refetchCollateral } = useQuery({
    queryKey: ['userCollateral', stacksAddress],
    queryFn: async () => {
      if (!stacksAddress) return null;

      try {
        const position = await stacksService.getUserPosition(stacksAddress);
        return position;
      } catch (error) {
        console.error('Error fetching user collateral:', error);
        return null;
      }
    },
    enabled: !!stacksAddress && isConnected('stacks'),
    refetchInterval: 10000,
  });

  // Get user's STX collateral balance from contract
  const { data: stxCollateral, refetch: refetchSTXCollateral } = useQuery({
    queryKey: ['stxCollateral', stacksAddress],
    queryFn: async () => {
      if (!stacksAddress) return null;

      try {
        const collateral = await stacksService.getSTXCollateral(stacksAddress);
        return collateral;
      } catch (error) {
        console.error('Error fetching STX collateral:', error);
        return null;
      }
    },
    enabled: !!stacksAddress && isConnected('stacks'),
    refetchInterval: 10000,
  });

  // Calculate collateral value
  const calculateCollateralValue = useCallback((
    symbol: string,
    amount: number
  ): number => {
    const price = priceOracleService.getPrice(symbol);
    return price * amount;
  }, []);

  // Calculate max borrow based on collateral
  const calculateMaxBorrow = useCallback((
    symbol: string,
    collateralAmount: number
  ): number => {
    const asset = COLLATERAL_ASSETS.find(a => a.symbol === symbol);
    if (!asset) return 0;
    
    const collateralValue = calculateCollateralValue(symbol, collateralAmount);
    return collateralValue * (asset.ltv / 100);
  }, [calculateCollateralValue]);

  // Calculate health factor
  const calculateHealthFactor = useCallback((
    collateralSymbol: string,
    collateralAmount: number,
    borrowedAmount: number
  ): number => {
    if (borrowedAmount === 0) return 0;
    
    const asset = COLLATERAL_ASSETS.find(a => a.symbol === collateralSymbol);
    if (!asset) return 0;
    
    const collateralValue = calculateCollateralValue(collateralSymbol, collateralAmount);
    // Liquidation threshold is typically higher than LTV
    const liquidationThreshold = asset.ltv + 5; // 5% buffer
    const maxBorrowAtLiquidation = collateralValue * (liquidationThreshold / 100);
    
    return maxBorrowAtLiquidation / borrowedAmount;
  }, [calculateCollateralValue]);

  // Deposit STX collateral (native) - actually locks STX in contract
  const depositSTXMutation = useMutation({
    mutationFn: async (amount: number) => {
      if (!stacksAddress) throw new Error('Stacks wallet not connected');
      if (!wallets.stacks) throw new Error('Stacks wallet not available');

      // Call the contract to deposit STX collateral
      const tx = await stacksService.depositSTXCollateral(wallets.stacks, amount);

      return {
        symbol: 'STX',
        amount,
        amountUSD: calculateCollateralValue('STX', amount),
        txHash: tx.txHash,
        sourceChain: 'stacks',
        status: 'pending' as const,
        timestamp: Date.now(),
      };
    },
    onSuccess: (deposit) => {
      setCollateralState(prev => ({
        ...prev,
        deposits: [...prev.deposits, deposit],
        totalValueUSD: prev.totalValueUSD + deposit.amountUSD,
        maxBorrowUSD: prev.maxBorrowUSD + calculateMaxBorrow('STX', deposit.amount),
      }));
      queryClient.invalidateQueries({ queryKey: ['userCollateral'] });
      queryClient.invalidateQueries({ queryKey: ['stxCollateral'] });
    },
  });

  // Withdraw STX collateral - unlocks STX from contract
  const withdrawSTXMutation = useMutation({
    mutationFn: async (amount: number) => {
      if (!stacksAddress) throw new Error('Stacks wallet not connected');
      if (!wallets.stacks) throw new Error('Stacks wallet not available');

      // Call the contract to withdraw STX collateral
      const tx = await stacksService.withdrawSTXCollateral(wallets.stacks, amount);

      return {
        symbol: 'STX',
        amount,
        txHash: tx.txHash,
        timestamp: Date.now(),
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userCollateral'] });
      queryClient.invalidateQueries({ queryKey: ['stxCollateral'] });
      refetchCollateral();
      refetchSTXCollateral();
    },
  });

  // Record cross-chain collateral deposit (ETH/BTC/SOL)
  // This is called after the deposit is verified on the source chain
  const recordCrossChainDeposit = useCallback(async (
    symbol: string,
    amount: number,
    txHash: string,
    sourceChain: string
  ): Promise<CollateralDeposit> => {
    const deposit: CollateralDeposit = {
      symbol,
      amount,
      amountUSD: calculateCollateralValue(symbol, amount),
      txHash,
      sourceChain,
      status: 'pending',
      timestamp: Date.now(),
    };

    setCollateralState(prev => ({
      ...prev,
      deposits: [...prev.deposits, deposit],
    }));

    // In production, this would call an attestation service to verify
    // and record the deposit on-chain
    // For now, we simulate confirmation after a delay
    setTimeout(() => {
      setCollateralState(prev => ({
        ...prev,
        deposits: prev.deposits.map(d => 
          d.txHash === txHash 
            ? { ...d, status: 'confirmed' as const }
            : d
        ),
        totalValueUSD: prev.totalValueUSD + deposit.amountUSD,
        maxBorrowUSD: prev.maxBorrowUSD + calculateMaxBorrow(symbol, amount),
      }));
    }, 5000);

    return deposit;
  }, [calculateCollateralValue, calculateMaxBorrow]);

  // Get collateral summary
  const getCollateralSummary = useCallback(() => {
    const confirmedDeposits = collateralState.deposits.filter(
      d => d.status === 'confirmed'
    );

    const bySymbol = confirmedDeposits.reduce((acc, d) => {
      if (!acc[d.symbol]) {
        acc[d.symbol] = { amount: 0, amountUSD: 0 };
      }
      acc[d.symbol].amount += d.amount;
      acc[d.symbol].amountUSD += d.amountUSD;
      return acc;
    }, {} as Record<string, { amount: number; amountUSD: number }>);

    return {
      deposits: confirmedDeposits,
      bySymbol,
      totalValueUSD: collateralState.totalValueUSD,
      maxBorrowUSD: collateralState.maxBorrowUSD,
    };
  }, [collateralState]);

  // Check if user can borrow a specific amount
  const canBorrow = useCallback((
    borrowAmount: number,
    currentBorrowed: number = 0
  ): boolean => {
    const totalBorrow = borrowAmount + currentBorrowed;
    return totalBorrow <= collateralState.maxBorrowUSD;
  }, [collateralState.maxBorrowUSD]);

  // Get health factor status
  const getHealthStatus = useCallback((healthFactor: number): {
    status: 'safe' | 'warning' | 'danger' | 'liquidatable';
    color: string;
    message: string;
  } => {
    if (healthFactor === 0) {
      return { status: 'safe', color: 'green', message: 'No active borrow' };
    }
    if (healthFactor >= 2) {
      return { status: 'safe', color: 'green', message: 'Position is healthy' };
    }
    if (healthFactor >= 1.5) {
      return { status: 'warning', color: 'yellow', message: 'Consider adding collateral' };
    }
    if (healthFactor >= 1) {
      return { status: 'danger', color: 'orange', message: 'At risk of liquidation' };
    }
    return { status: 'liquidatable', color: 'red', message: 'Position can be liquidated' };
  }, []);

  // Update collateral state from user position
  useEffect(() => {
    if (userCollateral) {
      const collateralAmt = Number(userCollateral.collateralAmount || 0);
      const borrowedAmt = Number(userCollateral.borrowedAmount || 0);
      const symbol = userCollateral.collateralSymbol || 'STX';

      const collateralValue = calculateCollateralValue(symbol, collateralAmt);
      const maxBorrow = calculateMaxBorrow(symbol, collateralAmt);
      const healthFactor = calculateHealthFactor(symbol, collateralAmt, borrowedAmt);

      setCollateralState(prev => ({
        ...prev,
        totalValueUSD: collateralValue,
        maxBorrowUSD: maxBorrow,
        healthFactor,
      }));
    }
  }, [userCollateral, calculateCollateralValue, calculateMaxBorrow, calculateHealthFactor]);

  return {
    // State
    collateralState,
    collateralAssets,
    userCollateral,
    stxCollateral,

    // Calculations
    calculateCollateralValue,
    calculateMaxBorrow,
    calculateHealthFactor,
    getCollateralSummary,
    canBorrow,
    getHealthStatus,

    // Actions
    depositSTX: depositSTXMutation.mutateAsync,
    withdrawSTX: withdrawSTXMutation.mutateAsync,
    recordCrossChainDeposit,
    refetchCollateral,
    refetchSTXCollateral,

    // Loading states
    isDepositingSTX: depositSTXMutation.isPending,
    isWithdrawingSTX: withdrawSTXMutation.isPending,
  };
}
