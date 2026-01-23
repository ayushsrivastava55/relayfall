/**
 * Multi-chain Wallet Context Provider
 * Manages wallet connections for Stacks, Ethereum, and Solana
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { connect as connectStacksWalletRpc } from '@stacks/connect';
import { useAccount as useWagmiAccount, useConnect as useWagmiConnect, useDisconnect as useWagmiDisconnect } from 'wagmi';
import { injected, walletConnect } from 'wagmi/connectors';
import type { WalletState, ChainType, WalletInfo } from '@/types';
import { APP_CONFIG } from '@/config';

interface WalletContextType {
  wallets: WalletState;
  connectStacks: () => Promise<void>;
  connectEthereum: () => Promise<void>;
  connectSolana: () => Promise<void>;
  disconnectWallet: (chain: ChainType) => Promise<void>;
  isConnected: (chain: ChainType) => boolean;
  getWallet: (chain: ChainType) => WalletInfo | null;
  refreshBalance: (chain: ChainType) => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);
const STACKS_ADDRESS_KEY = 'relayfall.stacksAddress';

export function WalletProvider({ children }: { children: React.ReactNode }) {
  // Stacks wallet state
  const [stacksWallet, setStacksWallet] = useState<WalletInfo | null>(null);

  // Ethereum wallet state (via Wagmi)
  const { address: ethAddress, isConnected: ethConnected } = useWagmiAccount();
  const { connect: wagmiConnect } = useWagmiConnect();
  const { disconnect: wagmiDisconnect } = useWagmiDisconnect();
  const [ethereumWallet, setEthereumWallet] = useState<WalletInfo | null>(null);

  // Solana wallet state
  const [solanaWallet, setSolanaWallet] = useState<WalletInfo | null>(null);

  const wallets: WalletState = {
    stacks: stacksWallet,
    ethereum: ethereumWallet,
    solana: solanaWallet,
    bitcoin: null, // Bitcoin uses different mechanism
  };

  // Update Ethereum wallet when Wagmi account changes
  useEffect(() => {
    if (ethConnected && ethAddress) {
      setEthereumWallet({
        address: ethAddress,
        chain: 'ethereum',
        isConnected: true,
      });
    } else {
      setEthereumWallet(null);
    }
  }, [ethConnected, ethAddress]);

  // Restore cached Stacks address (avoid prompting on refresh)
  useEffect(() => {
    try {
      const cached = localStorage.getItem(STACKS_ADDRESS_KEY);
      if (cached) {
        setStacksWallet({
          address: cached,
          chain: 'stacks',
          isConnected: true,
        });
      }
    } catch (error) {
      console.warn('Unable to read cached Stacks address:', error);
    }
  }, []);

  /**
   * Connect Stacks wallet (Hiro, Leather, Xverse)
   */
  const connectStacks = useCallback(async () => {
    try {
      if (stacksWallet?.isConnected) return;
      const result = await connectStacksWalletRpc({
        forceWalletSelect: true,
        persistWalletSelect: true,
        enableLocalStorage: true,
      });

      const preferredPrefix = APP_CONFIG.network === 'mainnet' ? 'S' : 'T';
      const stxEntry =
        result.addresses.find((entry) => entry.symbol === 'STX' && entry.address.startsWith(preferredPrefix)) ||
        result.addresses.find((entry) => entry.symbol === 'STX') ||
        result.addresses.find((entry) => entry.address.startsWith('S'));

      if (!stxEntry?.address) {
        throw new Error('No STX address returned from wallet');
      }

      const walletData: WalletInfo = {
        address: stxEntry.address,
        chain: 'stacks',
        isConnected: true,
      };
      setStacksWallet(walletData);
      try {
        localStorage.setItem(STACKS_ADDRESS_KEY, stxEntry.address);
      } catch (error) {
        console.warn('Unable to cache Stacks address:', error);
      }
    } catch (error) {
      console.error('Error connecting Stacks wallet:', error);
      throw error;
    }
  }, [stacksWallet?.isConnected]);

  /**
   * Connect Ethereum wallet (MetaMask, WalletConnect, etc.)
   */
  const connectEthereum = useCallback(async () => {
    try {
      // Try to connect with injected wallet (MetaMask)
      await wagmiConnect({ connector: injected() });
    } catch (error) {
      console.error('Error connecting Ethereum wallet:', error);
      // Fallback to WalletConnect
      try {
        await wagmiConnect({ connector: walletConnect({ projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || '' }) });
      } catch (wcError) {
        console.error('Error connecting with WalletConnect:', wcError);
        throw error;
      }
    }
  }, [wagmiConnect]);

  /**
   * Connect Solana wallet (Phantom, Solflare, etc.)
   */
  const connectSolana = useCallback(async () => {
    try {
      // Check if Phantom wallet is installed
      const provider = (window as any).solana;

      if (!provider?.isPhantom) {
        window.open('https://phantom.app/', '_blank');
        throw new Error('Phantom wallet not installed. Please install Phantom wallet.');
      }

      const response = await provider.connect();
      const walletData: WalletInfo = {
        address: response.publicKey.toString(),
        chain: 'solana',
        isConnected: true,
      };
      setSolanaWallet(walletData);
    } catch (error) {
      console.error('Error connecting Solana wallet:', error);
      throw error;
    }
  }, []);

  /**
   * Disconnect wallet for specific chain
   */
  const disconnectWallet = useCallback(async (chain: ChainType) => {
    try {
      switch (chain) {
        case 'stacks':
          setStacksWallet(null);
          try {
            localStorage.removeItem(STACKS_ADDRESS_KEY);
          } catch (error) {
            console.warn('Unable to clear cached Stacks address:', error);
          }
          break;
        case 'ethereum':
          await wagmiDisconnect();
          setEthereumWallet(null);
          break;
        case 'solana':
          const provider = (window as any).solana;
          if (provider?.disconnect) {
            await provider.disconnect();
          }
          setSolanaWallet(null);
          break;
        case 'bitcoin':
          // Bitcoin doesn't have traditional wallet connection
          break;
      }
    } catch (error) {
      console.error(`Error disconnecting ${chain} wallet:`, error);
      throw error;
    }
  }, [wagmiDisconnect]);

  /**
   * Check if wallet is connected for specific chain
   */
  const isConnected = useCallback((chain: ChainType): boolean => {
    return wallets[chain]?.isConnected || false;
  }, [wallets]);

  /**
   * Get wallet info for specific chain
   */
  const getWallet = useCallback((chain: ChainType): WalletInfo | null => {
    return wallets[chain] || null;
  }, [wallets]);

  /**
   * Refresh wallet balance for specific chain
   */
  const refreshBalance = useCallback(async (chain: ChainType) => {
    // This will be implemented when we add blockchain service layer
    console.log(`Refreshing balance for ${chain}`);
  }, []);

  const value: WalletContextType = {
    wallets,
    connectStacks,
    connectEthereum,
    connectSolana,
    disconnectWallet,
    isConnected,
    getWallet,
    refreshBalance,
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallets() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallets must be used within WalletProvider');
  }
  return context;
}
