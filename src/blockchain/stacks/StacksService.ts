/**
 * Stacks Blockchain Service
 * Handles all Stacks-specific blockchain interactions
 */

import { openSTXTransfer, makeSTXTokenTransfer, makeContractCall } from '@stacks/transactions';
import { StacksMainnet, StacksTestnet } from '@stacks/network';
import type { WalletInfo, BlockchainTransaction, CollateralAsset, CollateralPosition, SupplyPosition } from '@/types';
import { APP_CONFIG } from '@/config';

export class StacksService {
  private network: StacksMainnet | StacksTestnet;

  constructor() {
    this.network = APP_CONFIG.network === 'mainnet' ? new StacksMainnet() : new StacksTestnet();
  }

  /**
   * Get current network
   */
  getNetwork() {
    return this.network;
  }

  /**
   * Get STX balance for an address
   */
  async getSTXBalance(address: string): Promise<number> {
    try {
      const url = `${APP_CONFIG.stacks.apiUrl}/v2/accounts/${address}?proof=0`;
      const response = await fetch(url);
      const data = await response.json();

      if (data && data.balance) {
        // Convert micro-STX to STX (divide by 1,000,000)
        return parseInt(data.balance, 10) / 1_000_000;
      }
      return 0;
    } catch (error) {
      console.error('Error fetching STX balance:', error);
      throw error;
    }
  }

  /**
   * Get USDCx balance for an address
   */
  async getUSDCxBalance(address: string): Promise<number> {
    try {
      const contractAddress = APP_CONFIG.contracts.usdcxToken.address;
      const contractName = APP_CONFIG.contracts.usdcxToken.contractName;
      const url = `${APP_CONFIG.stacks.apiUrl}/v2/contracts/${contractAddress}/${contractName}/read-only/${contractName}::get-balance`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: address,
          arguments: [`0x${this.addressToVersionedBytes(address)}`],
        }),
      });

      const data = await response.json();
      if (data && data.result) {
        // USDCx has 6 decimals
        return parseInt(data.result.slice(2), 16) / 1_000_000;
      }
      return 0;
    } catch (error) {
      console.error('Error fetching USDCx balance:', error);
      return 0;
    }
  }

  /**
   * Supply USDCx to lending pool
   */
  async supplyUSDCx(
    wallet: WalletInfo,
    amount: number
  ): Promise<BlockchainTransaction> {
    try {
      const amountMicroUSDCx = Math.floor(amount * 1_000_000); // USDCx has 6 decimals

      const tx = await makeContractCall({
        contractAddress: APP_CONFIG.contracts.usdcxToken.address,
        contractName: APP_CONFIG.contracts.usdcxToken.contractName,
        functionName: 'transfer',
        functionArgs: [
          // Recipient (lending pool contract)
          this.stringToCV(APP_CONFIG.contracts.lendingPool.address),
          // Amount (in micro-USDCx)
          this.uintToCV(amountMicroUSDCx),
          // Memo (empty)
          this.noneToCV(),
        ],
        sender: wallet.address,
        network: this.network,
        postConditions: [], // Add post conditions for security
      });

      const transaction: BlockchainTransaction = {
        id: `${Date.now()}-supply`,
        type: 'supply_collateral',
        chain: 'stacks',
        from: wallet.address,
        to: APP_CONFIG.contracts.lendingPool.address,
        amount: amount.toString(),
        status: 'pending',
        timestamp: Date.now(),
      };

      return transaction;
    } catch (error) {
      console.error('Error supplying USDCx:', error);
      throw error;
    }
  }

  /**
   * Borrow USDCx against collateral
   */
  async borrowUSDCx(
    wallet: WalletInfo,
    collateralAsset: CollateralAsset,
    collateralAmount: number,
    borrowAmount: number
  ): Promise<BlockchainTransaction> {
    try {
      const borrowMicroUSDCx = Math.floor(borrowAmount * 1_000_000);

      const tx = await makeContractCall({
        contractAddress: APP_CONFIG.contracts.vaultManager.address,
        contractName: APP_CONFIG.contracts.vaultManager.contractName,
        functionName: 'borrow',
        functionArgs: [
          // Collateral asset
          this.stringToCV(collateralAsset.symbol),
          // Collateral amount
          this.uintToCV(collateralAmount),
          // Borrow amount
          this.uintToCV(borrowMicroUSDCx),
        ],
        sender: wallet.address,
        network: this.network,
        postConditions: [],
      });

      const transaction: BlockchainTransaction = {
        id: `${Date.now()}-borrow`,
        type: 'borrow_usdcx',
        chain: 'stacks',
        from: wallet.address,
        to: APP_CONFIG.contracts.vaultManager.address,
        amount: borrowAmount.toString(),
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          collateralAsset: collateralAsset.symbol,
          collateralAmount: collateralAmount.toString(),
        },
      };

      return transaction;
    } catch (error) {
      console.error('Error borrowing USDCx:', error);
      throw error;
    }
  }

  /**
   * Repay USDCx debt
   */
  async repayUSDCx(
    wallet: WalletInfo,
    positionId: string,
    amount: number
  ): Promise<BlockchainTransaction> {
    try {
      const amountMicroUSDCx = Math.floor(amount * 1_000_000);

      const tx = await makeContractCall({
        contractAddress: APP_CONFIG.contracts.vaultManager.address,
        contractName: APP_CONFIG.contracts.vaultManager.contractName,
        functionName: 'repay',
        functionArgs: [
          // Position ID
          this.stringToCV(positionId),
          // Repay amount
          this.uintToCV(amountMicroUSDCx),
        ],
        sender: wallet.address,
        network: this.network,
        postConditions: [],
      });

      const transaction: BlockchainTransaction = {
        id: `${Date.now()}-repay`,
        type: 'repay_debt',
        chain: 'stacks',
        from: wallet.address,
        to: APP_CONFIG.contracts.vaultManager.address,
        amount: amount.toString(),
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          positionId,
        },
      };

      return transaction;
    } catch (error) {
      console.error('Error repaying USDCx:', error);
      throw error;
    }
  }

  /**
   * Get user's positions
   */
  async getUserPositions(wallet: WalletInfo): Promise<{
    collateral: CollateralPosition[];
    supply: SupplyPosition[];
  }> {
    try {
      // This would fetch from the smart contract or indexer
      // For now, return empty arrays
      return {
        collateral: [],
        supply: [],
      };
    } catch (error) {
      console.error('Error fetching user positions:', error);
      return {
        collateral: [],
        supply: [],
      };
    }
  }

  /**
   * Broadcast signed transaction
   */
  async broadcastTransaction(tx: string): Promise<string> {
    try {
      const response = await fetch(`${APP_CONFIG.stacks.apiUrl}/v2/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tx,
          dry_run: false,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      return data.txId;
    } catch (error) {
      console.error('Error broadcasting transaction:', error);
      throw error;
    }
  }

  /**
   * Get transaction status
   */
  async getTransactionStatus(txId: string): Promise<{
    status: 'pending' | 'success' | 'error';
    result?: string;
  }> {
    try {
      const url = `${APP_CONFIG.stacks.apiUrl}/v2/transactions/${txId}`;
      const response = await fetch(url);

      if (!response.ok) {
        return { status: 'pending' };
      }

      const data = await response.json();

      if (data.status === 'success') {
        return { status: 'success', result: data.result };
      } else if (data.status === 'abort_by_response' || data.status === 'abort_by_post_condition') {
        return { status: 'error' };
      }

      return { status: 'pending' };
    } catch (error) {
      console.error('Error fetching transaction status:', error);
      return { status: 'pending' };
    }
  }

  // ============ Helper Methods ============

  private stringToCV(str: string): any {
    return { type: 'string', value: str };
  }

  private uintToCV(uint: number): any {
    return { type: 'uint', value: uint.toString() };
  }

  private noneToCV(): any {
    return { type: 'none' };
  }

  private addressToVersionedBytes(address: string): string {
    // Convert Stacks address to bytes (simplified)
    // In production, use proper address encoding
    return address;
  }
}

// Export singleton instance
export const stacksService = new StacksService();
