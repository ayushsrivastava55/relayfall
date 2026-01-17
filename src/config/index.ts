/**
 * Application configuration for RelayFall
 * Supports both testnet and mainnet environments
 */

import type { AppConfig, ChainConfig, CollateralAsset } from '@/types';

const NETWORK = import.meta.env.VITE_NETWORK || 'testnet';

// ============ Network Configurations ============

export const CHAIN_CONFIGS: Record<string, ChainConfig> = {
  stacks: {
    type: 'stacks',
    name: 'Stacks',
    network: NETWORK,
    chainId: NETWORK === 'mainnet' ? 1 : 2147483648,
    rpcUrl: NETWORK === 'mainnet'
      ? 'https://api.hiro.so'
      : 'https://api.testnet.hiro.so',
    explorerUrl: NETWORK === 'mainnet'
      ? 'https://explorer.stacks.co'
      : 'https://explorer.stacks.co/txid',
    nativeCurrency: {
      name: 'Stacks',
      symbol: 'STX',
      decimals: 6,
    },
  },
  ethereum: {
    type: 'ethereum',
    name: 'Ethereum',
    network: NETWORK,
    chainId: NETWORK === 'mainnet' ? 1 : 11155111, // Mainnet or Sepolia
    rpcUrl: NETWORK === 'mainnet'
      ? 'https://eth.llamarpc.com'
      : 'https://ethereum-sepolia.publicnode.com',
    explorerUrl: NETWORK === 'mainnet'
      ? 'https://etherscan.io'
      : 'https://sepolia.etherscan.io',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18,
    },
  },
  solana: {
    type: 'solana',
    name: 'Solana',
    network: NETWORK,
    rpcUrl: NETWORK === 'mainnet'
      ? 'https://api.mainnet-beta.solana.com'
      : 'https://api.devnet.solana.com',
    explorerUrl: NETWORK === 'mainnet'
      ? 'https://explorer.solana.com'
      : 'https://explorer.solana.com/?cluster=devnet',
    nativeCurrency: {
      name: 'Solana',
      symbol: 'SOL',
      decimals: 9,
    },
  },
  bitcoin: {
    type: 'bitcoin',
    name: 'Bitcoin',
    network: NETWORK,
    rpcUrl: '', // Bitcoin uses different mechanisms
    explorerUrl: NETWORK === 'mainnet'
      ? 'https://mempool.space'
      : 'https://mempool.space/testnet',
    nativeCurrency: {
      name: 'Bitcoin',
      symbol: 'BTC',
      decimals: 8,
    },
  },
};

// ============ Contract Addresses ============

// Testnet addresses (replace with actual deployed addresses)
const TESTNET_CONTRACTS = {
  vaultManager: {
    address: 'ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH', // Replace with actual
    contractName: 'vault-manager',
    chain: 'stacks',
  },
  lendingPool: {
    address: 'ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH', // Replace with actual
    contractName: 'lending-pool',
    chain: 'stacks',
  },
  usdcxToken: {
    address: 'ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH', // Replace with actual
    contractName: 'usdcx-token',
    chain: 'stacks',
  },
  // Ethereum collateral contracts
  ethCollateral: {
    address: NETWORK === 'mainnet'
      ? '0x...' // Replace with actual mainnet address
      : '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', // USDC on Sepolia
    chain: 'ethereum',
  },
  xReserve: {
    address: NETWORK === 'mainnet'
      ? '0x...' // Replace with actual
      : '0x008888878f94C0d87defdf0B07f46B93C1934442', // xReserve on Sepolia
    chain: 'ethereum',
  },
};

// ============ Collateral Assets Configuration ============

export const COLLATERAL_ASSETS: CollateralAsset[] = [
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    chain: 'bitcoin',
    decimals: 8,
    ltv: 75,
    price: 97500,
    icon: '₿',
    minCollateral: 0.0001,
    maxCollateral: 1000,
    contractAddress: undefined, // BTC uses native mechanism
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    chain: 'ethereum',
    decimals: 18,
    ltv: 80,
    price: 3200,
    icon: 'Ξ',
    minCollateral: 0.001,
    maxCollateral: 10000,
    contractAddress: TESTNET_CONTRACTS.ethCollateral.address,
  },
  {
    symbol: 'SOL',
    name: 'Solana',
    chain: 'solana',
    decimals: 9,
    ltv: 70,
    price: 185,
    icon: '◎',
    minCollateral: 0.01,
    maxCollateral: 100000,
    contractAddress: undefined, // Will be set when deployed
  },
  {
    symbol: 'STX',
    name: 'Stacks',
    chain: 'stacks',
    decimals: 6,
    ltv: 65,
    price: 1.85,
    icon: 'Ⓢ',
    minCollateral: 1,
    maxCollateral: 1000000,
    contractAddress: TESTNET_CONTRACTS.vaultManager.address,
  },
];

// ============ Pyth Oracle Configuration ============

const PYTH_PRICE_FEED_IDS = {
  // Testnet price feed IDs
  testnet: {
    BTC: '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
    ETH: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
    SOL: '0xef0d8b6fda2ceba41e15d5453645d959df9d2066f8b59d56d80337df8ea857d1',
    STX: '0x1db07771eb63330765651a24ed254c6d4a942c9d7a74b9a42770f1fc80d76628',
    USDC: '0xeaa020c61cc479712813461ce153894a96a6c003d9c934c8987f16a96de6c5c5',
  },
  // Mainnet price feed IDs
  mainnet: {
    BTC: '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
    ETH: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
    SOL: '0xef0d8b6fda2ceba41e15d5453645d959df9d2066f8b59d56d80337df8ea857d1',
    STX: '0x1db07771eb63330765651a24ed254c6d4a942c9d7a74b9a42770f1fc80d76628',
    USDC: '0xeaa020c61cc479712813461ce153894a96a6c003d9c934c8987f16a96de6c5c5',
  },
};

// ============ Application Config ============

export const APP_CONFIG: AppConfig = {
  network: NETWORK as 'mainnet' | 'testnet',
  stacks: {
    apiUrl: CHAIN_CONFIGS.stacks.rpcUrl,
    network: NETWORK as 'mainnet' | 'testnet',
  },
  ethereum: {
    rpcUrl: CHAIN_CONFIGS.ethereum.rpcUrl,
    chainId: CHAIN_CONFIGS.ethereum.chainId!,
  },
  solana: {
    rpcUrl: CHAIN_CONFIGS.solana.rpcUrl,
    commitment: 'confirmed',
  },
  contracts: {
    vaultManager: TESTNET_CONTRACTS.vaultManager,
    lendingPool: TESTNET_CONTRACTS.lendingPool,
    usdcxToken: TESTNET_CONTRACTS.usdcxToken,
  },
  oracles: {
    pyth: {
      endpoint: NETWORK === 'mainnet'
        ? 'https://xc-mainnet.pyth.network' // Or use Hermes for better reliability
        : 'https://xc-testnet.pyth.network',
      priceFeedIds: PYTH_PRICE_FEED_IDS[NETWORK],
    },
  },
};

// ============ Utility Functions ============

/**
 * Get chain configuration by type
 */
export function getChainConfig(chainType: string): ChainConfig {
  return CHAIN_CONFIGS[chainType] || CHAIN_CONFIGS.stacks;
}

/**
 * Get collateral asset by symbol
 */
export function getCollateralAsset(symbol: string): CollateralAsset | undefined {
  return COLLATERAL_ASSETS.find(asset => asset.symbol === symbol);
}

/**
 * Check if we're in testnet mode
 */
export function isTestnet(): boolean {
  return NETWORK === 'testnet';
}

/**
 * Get explorer URL for a transaction
 */
export function getExplorerUrl(chain: string, txHash: string): string {
  const config = getChainConfig(chain);
  return `${config.explorerUrl}/txid/${txHash}${chain === 'stacks' && isTestnet() ? '?chain=testnet' : ''}`;
}

/**
 * Format currency for display
 */
export function formatCurrency(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Format token amount with decimals
 */
export function formatTokenAmount(amount: string | number, decimals: number): string {
  const value = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: Math.min(decimals, 6),
  }).format(value);
}
