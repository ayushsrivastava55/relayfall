/**
 * USDCx Withdrawal Service for Stacks
 * Handles USDCx → USDC withdrawal (peg-out) via burn function
 * 
 * Reference: https://docs.stacks.co/more-guides/bridging-usdcx
 * 
 * Flow:
 * 1. Call burn() on .usdcx-v1 contract with amount, native domain, and ETH recipient
 * 2. Stacks attestation service receives burn event
 * 3. xReserve releases USDC to ETH recipient
 * 
 * Timing: varies by network and attestation processing
 * Minimum: 4.80 USDCx (includes ~$4.80 fee)
 */

import {
  makeContractCall,
  broadcastTransaction,
  AnchorMode,
  PostConditionMode,
  Pc,
  bufferCV,
  uintCV,
} from '@stacks/transactions';
import { STACKS_MAINNET, STACKS_TESTNET } from '@stacks/network';
import { APP_CONFIG } from '@/config';

// ============ Types ============

export interface WithdrawalConfig {
  network: 'mainnet' | 'testnet';
  usdcxContract: {
    address: string;
    name: string;
  };
  usdcxToken: {
    address: string;
    name: string;
    tokenName: string;
  };
  minWithdrawal: number; // Minimum USDCx amount (4.80)
}

export interface WithdrawalTransaction {
  txId: string;
  amount: string;
  ethRecipient: string;
  status: 'pending' | 'confirmed' | 'releasing' | 'completed' | 'failed';
  timestamp: number;
  estimatedArrival?: number;
}

export interface WithdrawalQuote {
  amount: string;
  fee: string;
  netAmount: string;
  estimatedTime: number; // seconds
  ethRecipient: string;
}

// ============ Constants ============

const USDCX_CONTRACTS = {
  mainnet: {
    address: 'SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE',
    name: 'usdcx-v1',
  },
  testnet: {
    address: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
    name: 'usdcx-v1',
  },
};

const USDCX_TOKEN_CONTRACTS = {
  mainnet: {
    address: 'SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE',
    name: 'usdcx',
    tokenName: 'usdcx-token',
  },
  testnet: {
    address: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
    name: 'usdcx',
    tokenName: 'usdcx-token',
  },
};

const WITHDRAWAL_FEE = 4.80; // ~$4.80 fee for peg-out
const MIN_WITHDRAWAL = 4.80; // Minimum withdrawal amount
const ETHEREUM_NATIVE_DOMAIN = 0;

// ============ Service ============

export class USDCxWithdrawalService {
  private config: WithdrawalConfig;
  private network: typeof STACKS_MAINNET | typeof STACKS_TESTNET;

  constructor() {
    const isMainnet = APP_CONFIG.network === 'mainnet';
    
    this.config = {
      network: isMainnet ? 'mainnet' : 'testnet',
      usdcxContract: isMainnet ? USDCX_CONTRACTS.mainnet : USDCX_CONTRACTS.testnet,
      usdcxToken: isMainnet ? USDCX_TOKEN_CONTRACTS.mainnet : USDCX_TOKEN_CONTRACTS.testnet,
      minWithdrawal: MIN_WITHDRAWAL,
    };

    this.network = isMainnet ? STACKS_MAINNET : STACKS_TESTNET;
  }

  /**
   * Encode Ethereum address to bytes32 buffer for burn function
   * Left-pad 20-byte address to 32 bytes
   */
  private encodeEthRecipient(ethAddress: string): Uint8Array {
    const cleanAddress = ethAddress.startsWith('0x') 
      ? ethAddress.slice(2) 
      : ethAddress;
    
    if (cleanAddress.length !== 40) {
      throw new Error('Invalid Ethereum address');
    }
    
    // Left-pad to 32 bytes
    const padded = new Uint8Array(32);
    const addressBytes = Buffer.from(cleanAddress, 'hex');
    padded.set(addressBytes, 12); // 12 zero bytes + 20 address bytes
    
    return padded;
  }

  /**
   * Get withdrawal quote with fee calculation
   */
  getWithdrawalQuote(amount: string, ethRecipient: string): WithdrawalQuote {
    const amountNum = parseFloat(amount);
    
    if (amountNum < MIN_WITHDRAWAL) {
      throw new Error(`Minimum withdrawal is ${MIN_WITHDRAWAL} USDCx`);
    }
    
    const fee = WITHDRAWAL_FEE;
    const netAmount = Math.max(0, amountNum - fee);
    
    return {
      amount,
      fee: fee.toFixed(2),
      netAmount: netAmount.toFixed(2),
      estimatedTime: this.config.network === 'mainnet' ? 2700 : 900, // rough estimate
      ethRecipient,
    };
  }

  /**
   * Build the burn transaction for wallet signing
   * Returns transaction options that can be used with Stacks wallet
   */
  getBurnTransactionOptions(
    amount: string,
    ethRecipient: string,
    senderAddress: string
  ) {
    const amountMicro = BigInt(Math.floor(parseFloat(amount) * 1_000_000));
    const recipientBuffer = this.encodeEthRecipient(ethRecipient);
    
    // Post condition to ensure correct amount is burned
    const postConditions = [
      Pc.principal(senderAddress)
        .willSendEq(amountMicro)
        .ft(
          `${this.config.usdcxToken.address}.${this.config.usdcxToken.name}`,
          this.config.usdcxToken.tokenName
        ),
    ];

    return {
      network: this.network,
      anchorMode: AnchorMode.Any,
      contractAddress: this.config.usdcxContract.address,
      contractName: this.config.usdcxContract.name,
      functionName: 'burn',
      functionArgs: [
        uintCV(amountMicro),
        uintCV(ETHEREUM_NATIVE_DOMAIN),
        bufferCV(recipientBuffer),
      ],
      postConditionMode: PostConditionMode.Deny,
      postConditions,
    };
  }

  /**
   * Execute burn transaction (for server-side usage with private key)
   */
  async executeBurn(
    amount: string,
    ethRecipient: string,
    senderKey: string
  ): Promise<WithdrawalTransaction> {
    const amountMicro = BigInt(Math.floor(parseFloat(amount) * 1_000_000));
    const recipientBuffer = this.encodeEthRecipient(ethRecipient);

    try {
      const txOptions = {
        network: this.network,
        anchorMode: AnchorMode.Any,
        contractAddress: this.config.usdcxContract.address,
        contractName: this.config.usdcxContract.name,
        functionName: 'burn',
        functionArgs: [
          uintCV(amountMicro),
          uintCV(ETHEREUM_NATIVE_DOMAIN),
          bufferCV(recipientBuffer),
        ],
        senderKey,
        postConditionMode: PostConditionMode.Allow,
        fee: 10000n, // 0.01 STX
      };

      const transaction = await makeContractCall(txOptions);
      const broadcastResponse = await broadcastTransaction({ 
        transaction, 
        network: this.network 
      });

      if ('error' in broadcastResponse) {
        throw new Error(broadcastResponse.error);
      }

      const estimatedTime = this.config.network === 'mainnet' ? 2700 : 900;

      return {
        txId: broadcastResponse.txid,
        amount,
        ethRecipient,
        status: 'pending',
        timestamp: Date.now(),
        estimatedArrival: Date.now() + (estimatedTime * 1000),
      };
    } catch (error) {
      console.error('Burn transaction failed:', error);
      throw error;
    }
  }

  /**
   * Get USDCx contract info
   */
  getContractInfo() {
    return {
      ...this.config.usdcxContract,
      fullIdentifier: `${this.config.usdcxContract.address}.${this.config.usdcxContract.name}`,
    };
  }

  /**
   * Get minimum withdrawal amount
   */
  getMinWithdrawal(): number {
    return this.config.minWithdrawal;
  }

  /**
   * Get withdrawal fee
   */
  getWithdrawalFee(): number {
    return WITHDRAWAL_FEE;
  }

  /**
   * Get estimated time for withdrawal
   */
  getEstimatedTime(): { seconds: number; display: string } {
    const seconds = this.config.network === 'mainnet' ? 2700 : 900;
    const minutes = Math.ceil(seconds / 60);
    return {
      seconds,
      display: `~${minutes} minutes (est.)`,
    };
  }
}

// Export singleton
export const usdcxWithdrawalService = new USDCxWithdrawalService();
