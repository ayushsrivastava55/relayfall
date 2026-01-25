/**
 * Transaction History Hook
 * Tracks and stores user transactions locally and fetches from blockchain
 */

import { useState, useEffect, useCallback } from 'react';
import { useWallets } from '@/store/WalletContext';
import { APP_CONFIG } from '@/config';
import type { BlockchainTransaction, TransactionStatus } from '@/types';

const STORAGE_KEY = 'relayfall.transactions';
const MAX_STORED_TRANSACTIONS = 100;

export interface TransactionHistoryItem extends BlockchainTransaction {
  confirmedAt?: number;
  blockHeight?: number;
}

interface UseTransactionHistoryReturn {
  transactions: TransactionHistoryItem[];
  pendingCount: number;
  addTransaction: (tx: BlockchainTransaction) => void;
  updateTransaction: (txHash: string, updates: Partial<TransactionHistoryItem>) => void;
  clearHistory: () => void;
  refreshStatus: (txHash: string) => Promise<void>;
  refreshAllPending: () => Promise<void>;
  isLoading: boolean;
}

export function useTransactionHistory(): UseTransactionHistoryReturn {
  const { wallets } = useWallets();
  const stacksAddress = wallets.stacks?.address;
  
  const [transactions, setTransactions] = useState<TransactionHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load transactions from localStorage on mount
  useEffect(() => {
    if (!stacksAddress) {
      setTransactions([]);
      return;
    }

    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}.${stacksAddress}`);
      if (stored) {
        const parsed = JSON.parse(stored) as TransactionHistoryItem[];
        setTransactions(parsed);
      }
    } catch (error) {
      console.error('Error loading transaction history:', error);
    }
  }, [stacksAddress]);

  // Save transactions to localStorage when they change
  useEffect(() => {
    if (!stacksAddress || transactions.length === 0) return;

    try {
      const toStore = transactions.slice(0, MAX_STORED_TRANSACTIONS);
      localStorage.setItem(`${STORAGE_KEY}.${stacksAddress}`, JSON.stringify(toStore));
    } catch (error) {
      console.error('Error saving transaction history:', error);
    }
  }, [transactions, stacksAddress]);

  // Add a new transaction
  const addTransaction = useCallback((tx: BlockchainTransaction) => {
    setTransactions(prev => {
      // Check if transaction already exists
      const exists = prev.some(t => t.txHash === tx.txHash);
      if (exists) return prev;
      
      return [tx, ...prev].slice(0, MAX_STORED_TRANSACTIONS);
    });
  }, []);

  // Update an existing transaction
  const updateTransaction = useCallback((txHash: string, updates: Partial<TransactionHistoryItem>) => {
    setTransactions(prev => 
      prev.map(tx => 
        tx.txHash === txHash ? { ...tx, ...updates } : tx
      )
    );
  }, []);

  // Clear transaction history
  const clearHistory = useCallback(() => {
    setTransactions([]);
    if (stacksAddress) {
      localStorage.removeItem(`${STORAGE_KEY}.${stacksAddress}`);
    }
  }, [stacksAddress]);

  // Refresh status of a specific transaction
  const refreshStatus = useCallback(async (txHash: string) => {
    if (!txHash) return;

    try {
      const response = await fetch(
        `${APP_CONFIG.stacks.apiUrl}/extended/v1/tx/${txHash}`
      );

      if (!response.ok) {
        // Transaction not found yet - still pending
        return;
      }

      const data = await response.json();
      
      let status: TransactionStatus = 'pending';
      if (data.tx_status === 'success') {
        status = 'confirmed';
      } else if (data.tx_status === 'abort_by_response' || data.tx_status === 'abort_by_post_condition') {
        status = 'failed';
      } else if (data.tx_status === 'pending') {
        status = 'pending';
      }

      updateTransaction(txHash, {
        status,
        confirmedAt: data.burn_block_time ? data.burn_block_time * 1000 : undefined,
        blockHeight: data.block_height,
      });
    } catch (error) {
      console.error('Error refreshing transaction status:', error);
    }
  }, [updateTransaction]);

  // Refresh all pending transactions
  const refreshAllPending = useCallback(async () => {
    setIsLoading(true);
    
    const pendingTxs = transactions.filter(tx => tx.status === 'pending' && tx.txHash);
    
    await Promise.all(
      pendingTxs.map(tx => refreshStatus(tx.txHash!))
    );
    
    setIsLoading(false);
  }, [transactions, refreshStatus]);

  // Auto-refresh pending transactions
  useEffect(() => {
    const pendingTxs = transactions.filter(tx => tx.status === 'pending');
    if (pendingTxs.length === 0) return;

    const interval = setInterval(() => {
      refreshAllPending();
    }, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, [transactions, refreshAllPending]);

  // Calculate pending count
  const pendingCount = transactions.filter(tx => tx.status === 'pending').length;

  return {
    transactions,
    pendingCount,
    addTransaction,
    updateTransaction,
    clearHistory,
    refreshStatus,
    refreshAllPending,
    isLoading,
  };
}

export default useTransactionHistory;
