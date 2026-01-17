/**
 * Ethereum Blockchain Service
 * Handles Ethereum cross-chain collateral operations
 */

import { createPublicClient, createWalletClient, http, parseUnits, type Address } from 'viem';
import { sepolia, mainnet } from 'viem/chains';
import type { WalletInfo, BlockchainTransaction, CollateralAsset } from '@/types';
import { APP_CONFIG } from '@/config';

// ERC20 ABI for USDC approval and transfers
const ERC20_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: 'success', type: 'bool' }],
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ name: 'remaining', type: 'uint256' }],
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: 'balance', type: 'uint256' }],
  },
  {
    name: 'transfer',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: 'success', type: 'bool' }],
  },
] as const;

// Collateral contract ABI (simplified)
const COLLATERAL_ABI = [
  {
    name: 'depositCollateral',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'amount', type: 'uint256' },
      { name: 'stacksRecipient', type: 'bytes32' },
    ],
    outputs: [{ name: 'positionId', type: 'uint256' }],
  },
  {
    name: 'withdrawCollateral',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'positionId', type: 'uint256' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [],
  },
] as const;

export class EthereumService {
  private chain: typeof mainnet | typeof sepolia;
  private publicClient: ReturnType<typeof createPublicClient>;

  constructor() {
    this.chain = APP_CONFIG.network === 'mainnet' ? mainnet : sepolia;

    this.publicClient = createPublicClient({
      chain: this.chain,
      transport: http(APP_CONFIG.ethereum.rpcUrl),
    });
  }

  /**
   * Get ETH balance for an address
   */
  async getETHBalance(address: Address): Promise<number> {
    try {
      const balance = await this.publicClient.getBalance({
        address,
      });

      // Convert wei to ETH
      return Number(balance) / 1e18;
    } catch (error) {
      console.error('Error fetching ETH balance:', error);
      throw error;
    }
  }

  /**
   * Get ERC20 token balance (e.g., USDC)
   */
  async getTokenBalance(tokenAddress: Address, userAddress: Address): Promise<number> {
    try {
      const balance = await this.publicClient.readContract({
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [userAddress],
      });

      // USDC has 6 decimals
      return Number(balance) / 1e6;
    } catch (error) {
      console.error('Error fetching token balance:', error);
      throw error;
    }
  }

  /**
   * Approve collateral contract to spend USDC
   */
  async approveUSDC(
    wallet: WalletInfo,
    amount: number
  ): Promise<BlockchainTransaction> {
    try {
      // This would be called from a wallet interaction
      // For now, return a placeholder transaction

      const usdcAddress = APP_CONFIG.network === 'mainnet'
        ? '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as Address // Mainnet USDC
        : '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as Address; // Sepolia USDC

      const collateralAddress = APP_CONFIG.network === 'mainnet'
        ? '0x...' as Address // Replace with actual contract
        : '0x008888878f94C0d87defdf0B07f46B93C1934442' as Address; // xReserve on Sepolia

      const amountWei = parseUnits(amount.toString(), 6);

      const transaction: BlockchainTransaction = {
        id: `${Date.now()}-approve`,
        type: 'supply_collateral',
        chain: 'ethereum',
        from: wallet.address,
        to: usdcAddress,
        amount: amount.toString(),
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          contractCall: 'approve',
          spender: collateralAddress,
        },
      };

      return transaction;
    } catch (error) {
      console.error('Error approving USDC:', error);
      throw error;
    }
  }

  /**
   * Deposit ETH as cross-chain collateral
   */
  async depositETHCollateral(
    wallet: WalletInfo,
    amount: number,
    stacksRecipient: string
  ): Promise<BlockchainTransaction> {
    try {
      // Convert ETH amount to wei
      const amountWei = parseUnits(amount.toString(), 18);

      // Encode Stacks address to bytes32
      const stacksRecipientBytes32 = this.encodeStacksAddress(stacksRecipient);

      const transaction: BlockchainTransaction = {
        id: `${Date.now()}-eth-collateral`,
        type: 'supply_collateral',
        chain: 'ethereum',
        from: wallet.address,
        to: APP_CONFIG.contracts.vaultManager.address,
        amount: amount.toString(),
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          collateralAsset: 'ETH',
          stacksRecipient,
          stacksRecipientBytes32,
        },
      };

      return transaction;
    } catch (error) {
      console.error('Error depositing ETH collateral:', error);
      throw error;
    }
  }

  /**
   * Deposit ERC20 token as collateral
   */
  async depositTokenCollateral(
    wallet: WalletInfo,
    tokenAddress: Address,
    amount: number,
    stacksRecipient: string
  ): Promise<BlockchainTransaction> {
    try {
      const stacksRecipientBytes32 = this.encodeStacksAddress(stacksRecipient);

      const transaction: BlockchainTransaction = {
        id: `${Date.now()}-token-collateral`,
        type: 'supply_collateral',
        chain: 'ethereum',
        from: wallet.address,
        to: tokenAddress,
        amount: amount.toString(),
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          tokenAddress,
          stacksRecipient,
          stacksRecipientBytes32,
        },
      };

      return transaction;
    } catch (error) {
      console.error('Error depositing token collateral:', error);
      throw error;
    }
  }

  /**
   * Encode Stacks address to bytes32 format
   * Format: 11 zero bytes + 1 version byte + 20 hash160 bytes
   */
  private encodeStacksAddress(stacksAddress: string): string {
    try {
      // Split the Stacks address to get version and hash160
      // Stacks addresses format: {version}{hash160} with checksum
      // This is a simplified version - in production use proper encoding

      const bytes = new Uint8Array(32);
      bytes.fill(0); // First 11 bytes are zeros

      // For simplicity, we'll use a basic encoding
      // In production, use @stacks/transactions for proper encoding
      const addressBytes = new TextEncoder().encode(stacksAddress);
      bytes.set(addressBytes.slice(0, 21), 11);

      return '0x' + Buffer.from(bytes).toString('hex');
    } catch (error) {
      console.error('Error encoding Stacks address:', error);
      throw error;
    }
  }

  /**
   * Get gas price
   */
  async getGasPrice(): Promise<bigint> {
    try {
      const gasPrice = await this.publicClient.getGasPrice();
      return gasPrice;
    } catch (error) {
      console.error('Error fetching gas price:', error);
      throw error;
    }
  }

  /**
   * Estimate gas for transaction
   */
  async estimateGas(
    to: Address,
    data: string
  ): Promise<bigint> {
    try {
      const gasEstimate = await this.publicClient.estimateGas({
        to,
        data: data as `0x${string}`,
      });

      return gasEstimate;
    } catch (error) {
      console.error('Error estimating gas:', error);
      throw error;
    }
  }

  /**
   * Wait for transaction confirmation
   */
  async waitForTransaction(txHash: string): Promise<{
    status: 'success' | 'reverted';
    blockNumber?: bigint;
    blockHash?: string;
  }> {
    try {
      const receipt = await this.publicClient.waitForTransactionReceipt({
        hash: txHash as `0x${string}`,
      });

      return {
        status: receipt.status === 'success' ? 'success' : 'reverted',
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
      };
    } catch (error) {
      console.error('Error waiting for transaction:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const ethereumService = new EthereumService();
