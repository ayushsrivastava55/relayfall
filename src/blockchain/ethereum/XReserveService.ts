/**
 * Circle xReserve Bridge Service
 * Handles programmatic USDC → USDCx bridging via Circle's xReserve protocol
 * 
 * Documentation: https://developers.circle.com/xreserve
 * Stacks USDCx: https://docs.stacks.co/learn/bridging/usdcx
 */

import { 
  createPublicClient, 
  createWalletClient, 
  http, 
  parseUnits, 
  formatUnits,
  type Address,
  type Hash,
  type PublicClient,
  type WalletClient,
  encodePacked,
  keccak256,
  toHex,
} from 'viem';
import { mainnet, sepolia } from 'viem/chains';
import { Address as StacksAddress } from '@stacks/transactions';
import { APP_CONFIG } from '@/config';

const C32_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

// ============ Types ============

export interface BridgeConfig {
  network: 'mainnet' | 'testnet';
  xReserveAddress: Address;
  usdcAddress: Address;
  stacksDomainId: number;
}

export interface BridgeTransaction {
  hash: Hash;
  amount: string;
  recipient: string;
  status: 'pending' | 'confirmed' | 'minting' | 'completed' | 'failed';
  timestamp: number;
  estimatedArrival?: number;
}

export interface BridgeQuote {
  amount: string;
  fee: string;
  estimatedTime: number; // in seconds
  recipient: string;
}

// ============ ABIs ============

const XRESERVE_ABI = [
  {
    name: 'depositToRemote',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'value', type: 'uint256' },
      { name: 'remoteDomain', type: 'uint32' },
      { name: 'remoteRecipient', type: 'bytes32' },
      { name: 'localToken', type: 'address' },
      { name: 'maxFee', type: 'uint256' },
      { name: 'hookData', type: 'bytes' },
    ],
    outputs: [],
  },
  {
    name: 'getDepositFee',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'remoteDomain', type: 'uint32' },
      { name: 'value', type: 'uint256' },
    ],
    outputs: [{ name: 'fee', type: 'uint256' }],
  },
] as const;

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
    outputs: [{ name: 'amount', type: 'uint256' }],
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: 'balance', type: 'uint256' }],
  },
  {
    name: 'decimals',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: 'decimals', type: 'uint8' }],
  },
] as const;

// ============ Stacks Address Encoding ============

/**
 * Encode a Stacks address to bytes32 format for xReserve
 * Per official docs: 11 zero bytes + version byte + 20-byte hash160 = 32 bytes
 * Reference: https://docs.stacks.co/more-guides/bridging-usdcx
 */
export function encodeStacksRecipient(stacksAddress: string): `0x${string}` {
  // Validate address prefix
  if (!stacksAddress.startsWith('ST') && !stacksAddress.startsWith('SP')) {
    throw new Error('Invalid Stacks address: must start with ST or SP');
  }
  
  const parsed = StacksAddress.parse(stacksAddress);
  const version = 'version' in parsed
    ? parsed.version
    : C32_ALPHABET.indexOf(parsed.versionChar.toUpperCase());
  if (version < 0) {
    throw new Error('Invalid Stacks address: unrecognized version');
  }

  const hashBytes = hexToBytes(parsed.hash160);

  if (hashBytes.length !== 20) {
    throw new Error('Invalid Stacks address: unexpected hash160 length');
  }

  // Format: 11 zero bytes + 1 version byte + 20 hash bytes = 32 bytes
  const padded = new Uint8Array(32);
  padded[11] = version;
  padded.set(hashBytes, 12);

  return `0x${Array.from(padded).map(b => b.toString(16).padStart(2, '0')).join('')}`;
}

function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) {
    throw new Error('Invalid hex string length');
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Encode Ethereum address to bytes32 for Stacks withdrawal
 * Left-pad 20-byte ETH address to 32 bytes
 */
export function encodeEthRecipient(ethAddress: string): Uint8Array {
  // Remove 0x prefix if present
  const cleanAddress = ethAddress.startsWith('0x') ? ethAddress.slice(2) : ethAddress;
  
  if (cleanAddress.length !== 40) {
    throw new Error('Invalid Ethereum address: must be 20 bytes');
  }
  
  // Create 32-byte buffer with left padding
  const padded = new Uint8Array(32);
  // Convert hex string to bytes (browser-compatible)
  const addressBytes = new Uint8Array(
    cleanAddress.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16))
  );
  padded.set(addressBytes, 12); // 12 zero bytes + 20 address bytes
  
  return padded;
}

// ============ XReserve Bridge Service ============

export class XReserveBridgeService {
  private publicClient: PublicClient;
  private config: BridgeConfig;

  constructor() {
    const isMainnet = APP_CONFIG.network === 'mainnet';
    const chain = isMainnet ? mainnet : sepolia;
    
    this.config = {
      network: isMainnet ? 'mainnet' : 'testnet',
      xReserveAddress: isMainnet 
        ? '0x8888888199b2Df864bf678259607d6D5EBb4e3Ce' 
        : '0x008888878f94C0d87defdf0B07f46B93C1934442',
      usdcAddress: isMainnet 
        ? '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' 
        : '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
      stacksDomainId: 10003,
    };

    this.publicClient = createPublicClient({
      chain,
      transport: http(APP_CONFIG.ethereum.rpcUrl),
    }) as PublicClient;
  }

  /**
   * Get USDC balance for an Ethereum address
   */
  async getUSDCBalance(address: Address): Promise<string> {
    const balance = await this.publicClient.readContract({
      address: this.config.usdcAddress,
      abi: ERC20_ABI,
      functionName: 'balanceOf',
      args: [address],
    } as any);
    
    return formatUnits(balance as bigint, 6); // USDC has 6 decimals
  }

  /**
   * Check current USDC allowance for xReserve
   */
  async getAllowance(ownerAddress: Address): Promise<string> {
    const allowance = await this.publicClient.readContract({
      address: this.config.usdcAddress,
      abi: ERC20_ABI,
      functionName: 'allowance',
      args: [ownerAddress, this.config.xReserveAddress],
    } as any);
    
    return formatUnits(allowance as bigint, 6);
  }

  /**
   * Get a quote for bridging USDC to USDCx
   */
  async getBridgeQuote(amount: string, stacksRecipient: string): Promise<BridgeQuote> {
    const amountWei = parseUnits(amount, 6);
    
    // xReserve typically has minimal or no fees for deposits
    // Actual fee calculation would come from contract
    let fee = '0';
    try {
      const feeWei = await this.publicClient.readContract({
        address: this.config.xReserveAddress,
        abi: XRESERVE_ABI,
        functionName: 'getDepositFee',
        args: [this.config.stacksDomainId, amountWei],
      } as any);
      fee = formatUnits(feeWei as bigint, 6);
    } catch {
      // Fee function may not exist on all versions
      fee = '0';
    }
    
    return {
      amount,
      fee,
      estimatedTime: 900, // ~15 minutes typical bridging time
      recipient: stacksRecipient,
    };
  }

  /**
   * Approve USDC spending for xReserve contract
   * Returns the transaction request for wallet signing
   */
  getApproveTransaction(amount: string): {
    to: Address;
    data: `0x${string}`;
    value: bigint;
  } {
    const amountWei = parseUnits(amount, 6);
    
    // Encode the approve function call
    const data = encodePacked(
      ['bytes4', 'address', 'uint256'],
      [
        '0x095ea7b3', // approve(address,uint256) selector
        this.config.xReserveAddress,
        amountWei,
      ]
    ) as `0x${string}`;
    
    return {
      to: this.config.usdcAddress,
      data,
      value: BigInt(0),
    };
  }

  /**
   * Get the deposit transaction for bridging USDC → USDCx
   * Returns the transaction request for wallet signing
   */
  getDepositTransaction(
    amount: string, 
    stacksRecipient: string,
    maxFee: string
  ): {
    to: Address;
    data: `0x${string}`;
    value: bigint;
  } {
    // maxFee should be >= getDepositFee(remoteDomain, amount) to avoid mint failures.
    const amountWei = parseUnits(amount, 6);
    const maxFeeWei = parseUnits(maxFee, 6);
    const remoteRecipient = encodeStacksRecipient(stacksRecipient);
    
    // Encode depositToRemote function call
    // depositToRemote(uint256 value, uint32 remoteDomain, bytes32 remoteRecipient, address localToken, uint256 maxFee, bytes hookData)
    const functionSelector = '0x9b4c3a1a'; // depositToRemote selector
    
    const data = encodePacked(
      ['bytes4', 'uint256', 'uint32', 'bytes32', 'address', 'uint256', 'bytes'],
      [
        functionSelector as `0x${string}`,
        amountWei,
        this.config.stacksDomainId,
        remoteRecipient,
        this.config.usdcAddress,
        maxFeeWei,
        '0x' as `0x${string}`,
      ]
    ) as `0x${string}`;
    
    return {
      to: this.config.xReserveAddress,
      data,
      value: BigInt(0),
    };
  }

  /**
   * Monitor a bridge transaction status
   */
  async getTransactionStatus(txHash: Hash): Promise<BridgeTransaction['status']> {
    try {
      const receipt = await this.publicClient.getTransactionReceipt({ hash: txHash });
      
      if (receipt.status === 'success') {
        // Transaction confirmed on Ethereum
        // USDCx minting happens automatically via attestation service
        return 'minting';
      } else if (receipt.status === 'reverted') {
        return 'failed';
      }
      
      return 'pending';
    } catch {
      return 'pending';
    }
  }

  /**
   * Get xReserve contract address
   */
  getXReserveAddress(): Address {
    return this.config.xReserveAddress;
  }

  /**
   * Get USDC contract address
   */
  getUSDCAddress(): Address {
    return this.config.usdcAddress;
  }

  /**
   * Get Stacks domain ID
   */
  getStacksDomainId(): number {
    return this.config.stacksDomainId;
  }

  /**
   * Get bridge configuration
   */
  getConfig(): BridgeConfig {
    return { ...this.config };
  }
}

// Export singleton instance
export const xReserveBridgeService = new XReserveBridgeService();
