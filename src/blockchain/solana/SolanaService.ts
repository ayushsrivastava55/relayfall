/**
 * Solana Blockchain Service
 * Handles Solana cross-chain collateral operations
 */

import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import type { WalletInfo, BlockchainTransaction } from '@/types';
import { APP_CONFIG } from '@/config';

export class SolanaService {
  private connection: Connection;

  constructor() {
    this.connection = new Connection(
      APP_CONFIG.solana.rpcUrl,
      APP_CONFIG.solana.commitment
    );
  }

  /**
   * Get SOL balance for an address
   */
  async getSOLBalance(address: string): Promise<number> {
    try {
      const publicKey = new PublicKey(address);
      const balance = await this.connection.getBalance(publicKey);

      // Convert lamports to SOL
      return balance / LAMPORTS_PER_SOL;
    } catch (error) {
      console.error('Error fetching SOL balance:', error);
      throw error;
    }
  }

  /**
   * Get SPL token balance
   */
  async getTokenBalance(
    tokenMintAddress: string,
    walletAddress: string
  ): Promise<number> {
    try {
      const tokenMintPubkey = new PublicKey(tokenMintAddress);
      const walletPubkey = new PublicKey(walletAddress);

      // Get token accounts
      const tokenAccounts = await this.connection.getTokenAccountsByOwner(
        walletPubkey,
        { mint: tokenMintPubkey }
      );

      if (tokenAccounts.value.length === 0) {
        return 0;
      }

      // Get balance from first token account
      const balance = await this.connection.getTokenAccountBalance(
        tokenAccounts.value[0].pubkey
      );

      return parseFloat(balance.value.amount || '0');
    } catch (error) {
      console.error('Error fetching token balance:', error);
      throw error;
    }
  }

  /**
   * Deposit SOL as cross-chain collateral
   */
  async depositSOLCollateral(
    wallet: WalletInfo,
    amount: number,
    stacksRecipient: string
  ): Promise<BlockchainTransaction> {
    try {
      const amountLamports = Math.floor(amount * LAMPORTS_PER_SOL);

      // Create transaction to transfer SOL to collateral contract
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: new PublicKey(wallet.address),
          toPubkey: new PublicKey(this.getCollateralAddress()), // Collateral contract address
          lamports: amountLamports,
        })
      );

      const blockchainTx: BlockchainTransaction = {
        id: `${Date.now()}-sol-collateral`,
        type: 'supply_collateral',
        chain: 'solana',
        from: wallet.address,
        to: this.getCollateralAddress(),
        amount: amount.toString(),
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          collateralAsset: 'SOL',
          stacksRecipient,
          amountLamports,
        },
      };

      return blockchainTx;
    } catch (error) {
      console.error('Error depositing SOL collateral:', error);
      throw error;
    }
  }

  /**
   * Deposit SPL token as collateral
   */
  async depositTokenCollateral(
    wallet: WalletInfo,
    tokenMintAddress: string,
    amount: number,
    stacksRecipient: string
  ): Promise<BlockchainTransaction> {
    try {
      const blockchainTx: BlockchainTransaction = {
        id: `${Date.now()}-spl-collateral`,
        type: 'supply_collateral',
        chain: 'solana',
        from: wallet.address,
        to: this.getCollateralAddress(),
        amount: amount.toString(),
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          tokenMintAddress,
          stacksRecipient,
        },
      };

      return blockchainTx;
    } catch (error) {
      console.error('Error depositing token collateral:', error);
      throw error;
    }
  }

  /**
   * Create transaction to deposit SOL
   */
  async createDepositTransaction(
    fromAddress: string,
    amount: number
  ): Promise<Transaction> {
    try {
      const amountLamports = Math.floor(amount * LAMPORTS_PER_SOL);

      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: new PublicKey(fromAddress),
          toPubkey: new PublicKey(this.getCollateralAddress()),
          lamports: amountLamports,
        })
      );

      return transaction;
    } catch (error) {
      console.error('Error creating deposit transaction:', error);
      throw error;
    }
  }

  /**
   * Sign and send transaction
   */
  async signAndSendTransaction(
    transaction: Transaction,
    signTransaction: (tx: Transaction) => Promise<Transaction>
  ): Promise<string> {
    try {
      // Get latest blockhash
      const { blockhash } = await this.connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = new PublicKey(transaction.instructions[0].keys[0].pubkey);

      // Sign transaction
      const signedTransaction = await signTransaction(transaction);

      // Send transaction
      const signature = await this.connection.sendRawTransaction(
        signedTransaction.serialize()
      );

      return signature;
    } catch (error) {
      console.error('Error signing and sending transaction:', error);
      throw error;
    }
  }

  /**
   * Wait for transaction confirmation
   */
  async waitForTransaction(
    signature: string
  ): Promise<{
    status: 'confirmed' | 'failed';
    error?: string;
  }> {
    try {
      const confirmation = await this.connection.confirmTransaction(
        signature,
        APP_CONFIG.solana.commitment
      );

      if (confirmation.value.err) {
        return {
          status: 'failed',
          error: JSON.stringify(confirmation.value.err),
        };
      }

      return { status: 'confirmed' };
    } catch (error) {
      console.error('Error waiting for transaction:', error);
      throw error;
    }
  }

  /**
   * Get collateral contract address
   */
  private getCollateralAddress(): string {
    // Return the collateral contract address for Solana
    // This would be deployed separately
    return APP_CONFIG.network === 'mainnet'
      ? 'So11111111111111111111111111111111111111112' // Example mainnet address
      : 'So11111111111111111111111111111111111111112'; // Example devnet address
  }

  /**
   * Get rent exemption amount
   */
  async getRentExemption(accountSize: number): Promise<number> {
    try {
      const lamports = await this.connection.getMinimumBalanceForRentExemption(
        accountSize
      );

      return lamports / LAMPORTS_PER_SOL;
    } catch (error) {
      console.error('Error fetching rent exemption:', error);
      throw error;
    }
  }

  /**
   * Estimate transaction fee
   */
  async estimateTransactionFee(transaction: Transaction): Promise<number> {
    try {
      const fee = await this.connection.getFeeForMessage(
        transaction.compileMessage(),
        'confirmed'
      );

      return (fee.value || 0) / LAMPORTS_PER_SOL;
    } catch (error) {
      console.error('Error estimating transaction fee:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const solanaService = new SolanaService();
