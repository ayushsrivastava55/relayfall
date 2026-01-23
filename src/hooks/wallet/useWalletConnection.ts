/**
 * Wallet Connection Hook
 * Provides easy-to-use wallet connection methods for the UI
 */

import { useState, useCallback } from 'react';
import { useWallets } from '@/store/WalletContext';
import type { ChainType, WalletInfo } from '@/types';
import { stacksService } from '@/blockchain/stacks/StacksService';
import { ethereumService } from '@/blockchain/ethereum/EthereumService';

export interface UseWalletConnectionReturn {
  isConnecting: boolean;
  connectStacks: () => Promise<void>;
  connectEthereum: () => Promise<void>;
  connectSolana: () => Promise<void>;
  disconnectWallet: (chain: ChainType) => Promise<void>;
  isConnected: (chain: ChainType) => boolean;
  getWallet: (chain: ChainType) => WalletInfo | null;
  getWalletAddress: (chain: ChainType) => string;
  getBalance: (chain: ChainType) => Promise<number>;
}

export function useWalletConnection(): UseWalletConnectionReturn {
  const {
    connectStacks: connectStacksWallet,
    connectEthereum: connectEthereumWallet,
    connectSolana: connectSolanaWallet,
    disconnectWallet: disconnectWalletCtx,
    isConnected: isWalletConnected,
    getWallet: getWalletCtx,
    refreshBalance,
  } = useWallets();

  const [isConnecting, setIsConnecting] = useState(false);

  /**
   * Connect Stacks wallet
   */
  const connectStacks = useCallback(async () => {
    try {
      setIsConnecting(true);
      await connectStacksWallet();
    } catch (error) {
      console.error('Error connecting Stacks wallet:', error);
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, [connectStacksWallet]);

  /**
   * Connect Ethereum wallet
   */
  const connectEthereum = useCallback(async () => {
    try {
      setIsConnecting(true);
      await connectEthereumWallet();
    } catch (error) {
      console.error('Error connecting Ethereum wallet:', error);
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, [connectEthereumWallet]);

  /**
   * Connect Solana wallet
   */
  const connectSolana = useCallback(async () => {
    try {
      setIsConnecting(true);
      await connectSolanaWallet();
    } catch (error) {
      console.error('Error connecting Solana wallet:', error);
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, [connectSolanaWallet]);

  /**
   * Disconnect wallet
   */
  const disconnectWallet = useCallback(async (chain: ChainType) => {
    try {
      await disconnectWalletCtx(chain);
    } catch (error) {
      console.error(`Error disconnecting ${chain} wallet:`, error);
      throw error;
    }
  }, [disconnectWalletCtx]);

  /**
   * Check if wallet is connected
   */
  const isConnected = useCallback((chain: ChainType): boolean => {
    return isWalletConnected(chain);
  }, [isWalletConnected]);

  /**
   * Get wallet info
   */
  const getWallet = useCallback((chain: ChainType): WalletInfo | null => {
    return getWalletCtx(chain);
  }, [getWalletCtx]);

  /**
   * Get wallet address formatted for display
   */
  const getWalletAddress = useCallback((chain: ChainType): string => {
    const wallet = getWalletCtx(chain);
    if (!wallet) {
      return '';
    }

    const address = wallet.address;

    // Format address for display (show first 6 and last 4 characters)
    if (address.length <= 10) {
      return address;
    }

    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }, [getWalletCtx]);

  /**
   * Get wallet balance
   */
  const getBalance = useCallback(async (chain: ChainType): Promise<number> => {
    const wallet = getWalletCtx(chain);
    if (!wallet) {
      return 0;
    }

    try {
      let balance = 0;

      switch (chain) {
        case 'stacks':
          balance = await stacksService.getSTXBalance(wallet.address);
          break;
        case 'ethereum':
          balance = await ethereumService.getETHBalance(wallet.address as any);
          break;
        case 'solana':
          // Lazy-load Solana dependencies to avoid bundling issues in browsers
          {
            const { solanaService } = await import('@/blockchain/solana/SolanaService');
            balance = await solanaService.getSOLBalance(wallet.address);
          }
          break;
        case 'bitcoin':
          // Bitcoin doesn't have traditional balance queries
          balance = 0;
          break;
      }

      return balance;
    } catch (error) {
      console.error(`Error fetching ${chain} balance:`, error);
      return 0;
    }
  }, [getWalletCtx]);

  return {
    isConnecting,
    connectStacks,
    connectEthereum,
    connectSolana,
    disconnectWallet,
    isConnected,
    getWallet,
    getWalletAddress,
    getBalance,
  };
}
