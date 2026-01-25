/**
 * Core types for RelayFall cross-chain lending platform
 */

// ============ Blockchain Types ============

export type ChainType = 'stacks' | 'ethereum' | 'solana' | 'bitcoin';

export interface ChainConfig {
  type: ChainType;
  name: string;
  network: 'mainnet' | 'testnet' | 'devnet';
  chainId?: number;
  rpcUrl: string;
  explorerUrl: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

// ============ Wallet Types ============

export interface WalletInfo {
  address: string;
  chain: ChainType;
  isConnected: boolean;
  balance?: string;
}

export interface WalletState {
  stacks: WalletInfo | null;
  ethereum: WalletInfo | null;
  solana: WalletInfo | null;
  bitcoin: WalletInfo | null;
}

// ============ Asset/Collateral Types ============

export interface CollateralAsset {
  symbol: string;
  name: string;
  chain: ChainType;
  decimals: number;
  ltv: number; // Loan-to-Value ratio in percentage
  price: number; // Current price in USD
  icon: string;
  minCollateral: number;
  maxCollateral: number;
  contractAddress?: string;
}

export interface TokenBalance {
  symbol: string;
  balance: string;
  decimals: number;
  valueUsd: number;
}

// ============ Position Types ============

export interface CollateralPosition {
  id: string;
  userAddress: string;
  collateralAsset: CollateralAsset;
  collateralAmount: string;
  collateralValueUsd: number;
  borrowAmount: string;
  borrowValueUsd: number;
  healthFactor: number;
  ltv: number;
  createdAt: number;
  updatedAt: number;
  status: 'active' | 'liquidated' | 'closed';
}

export interface SupplyPosition {
  id: string;
  userAddress: string;
  supplyAmount: string;
  supplyValueUsd: number;
  apy: number;
  earnings: string;
  earningsValueUsd: number;
  createdAt: number;
  updatedAt: number;
}

export interface UserPositions {
  collateral: CollateralPosition[];
  supply: SupplyPosition[];
  totalSupplied: number;
  totalBorrowed: number;
  netApy: number;
}

// ============ Transaction Types ============

export type TransactionStatus = 'pending' | 'confirming' | 'confirmed' | 'failed' | 'cancelled';

export type TransactionType =
  | 'connect_wallet'
  | 'supply_collateral'
  | 'deposit_collateral'
  | 'borrow_usdcx'
  | 'repay_debt'
  | 'withdraw_collateral'
  | 'withdraw_supply'
  | 'liquidate_position';

export interface BlockchainTransaction {
  id: string;
  type: TransactionType;
  chain: ChainType;
  from: string;
  to?: string;
  amount?: string;
  txHash?: string;
  status: TransactionStatus;
  timestamp: number;
  error?: string;
  metadata?: Record<string, any>;
}

// ============ Protocol Types ============

export interface LendingPoolStats {
  totalLiquidity: number;
  totalBorrowed: number;
  utilizationRate: number;
  supplyApy: number;
  borrowApr: number;
  suppliersCount: number;
  borrowersCount: number;
}

export interface PriceData {
  symbol: string;
  price: number;
  timestamp: number;
  change24h: number;
}

// ============ Cross-Chain Types ============

export interface CrossChainMessage {
  id: string;
  sourceChain: ChainType;
  destinationChain: ChainType;
  sourceTxHash: string;
  destinationTxHash?: string;
  status: 'pending' | 'confirmed' | 'failed';
  timestamp: number;
}

export interface BridgeFee {
  amount: string;
  token: string;
  estimatedTime: number; // in seconds
}

// ============ Smart Contract Types ============

export interface ContractConfig {
  address: string;
  abi?: any[];
  chain: ChainType;
}

export interface StacksContractConfig extends ContractConfig {
  chain: 'stacks';
  contractName: string;
  tokenName?: string;
}

export interface EthereumContractConfig extends ContractConfig {
  chain: 'ethereum';
}

// ============ API Response Types ============

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ============ UI State Types ============

export interface BorrowFormState {
  selectedAsset: CollateralAsset | null;
  collateralAmount: string;
  borrowAmount: string;
  healthFactor: number;
  isValid: boolean;
}

export interface SupplyFormState {
  amount: string;
  apy: number;
  projectedEarnings: {
    daily: number;
    monthly: number;
    yearly: number;
  };
}

// ============ Event Types ============

export type BlockchainEvent =
  | { type: 'WALLET_CONNECTED'; payload: { chain: ChainType; address: string } }
  | { type: 'WALLET_DISCONNECTED'; payload: { chain: ChainType } }
  | { type: 'TRANSACTION_PENDING'; payload: BlockchainTransaction }
  | { type: 'TRANSACTION_CONFIRMED'; payload: BlockchainTransaction }
  | { type: 'TRANSACTION_FAILED'; payload: { txId: string; error: string } }
  | { type: 'PRICE_UPDATE'; payload: PriceData }
  | { type: 'POSITION_UPDATE'; payload: CollateralPosition | SupplyPosition }
  | { type: 'LIQUIDATION_RISK'; payload: { positionId: string; healthFactor: number } };

// ============ Configuration Types ============

export interface AppConfig {
  network: 'mainnet' | 'testnet' | 'devnet';
  stacks: {
    apiUrl: string;
    network: 'mainnet' | 'testnet' | 'devnet';
  };
  ethereum: {
    rpcUrl: string;
    chainId: number;
  };
  solana: {
    rpcUrl: string;
    commitment: 'confirmed' | 'finalized';
  };
  contracts: {
    vaultManager: StacksContractConfig;
    lendingPool: StacksContractConfig;
    usdcxToken: StacksContractConfig;
  };
  oracles: {
    pyth: {
      endpoint: string;
      priceFeedIds: Record<string, string>;
    };
  };
}
