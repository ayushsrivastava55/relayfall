/**
 * Application configuration for RelayFall
 * Supports both testnet and mainnet environments
 */

import type { AppConfig, ChainConfig, CollateralAsset } from '@/types';

const NETWORK = (import.meta.env.VITE_NETWORK || 'devnet') as 'mainnet' | 'testnet' | 'devnet';

const STACKS_API_URL = NETWORK === 'mainnet'
  ? 'https://api.hiro.so'
  : NETWORK === 'testnet'
    ? 'https://api.testnet.hiro.so'
    : 'http://localhost:3999';

// ============ Network Configurations ============

export const CHAIN_CONFIGS: Record<string, ChainConfig> = {
  stacks: {
    type: 'stacks',
    name: 'Stacks',
    network: NETWORK,
    chainId: NETWORK === 'mainnet' ? 1 : 2147483648,
    rpcUrl: STACKS_API_URL,
    explorerUrl: NETWORK === 'mainnet'
      ? 'https://explorer.stacks.co'
      : NETWORK === 'testnet'
        ? 'https://explorer.stacks.co/txid'
        : 'http://localhost:8000',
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

// ============ Official USDCx Contract Addresses ============
// From: https://docs.stacks.co/learn/bridging/usdcx/contracts

// Mainnet addresses (Official Circle USDCx)
const MAINNET_CONTRACTS = {
  vaultManager: {
    address: 'SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE', // TODO: Deploy lending pool to mainnet
    contractName: 'relayfall-lending-pool-v1',
    chain: 'stacks' as const,
  },
  lendingPool: {
    address: 'SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE', // TODO: Deploy lending pool to mainnet
    contractName: 'relayfall-lending-pool-v1',
    chain: 'stacks' as const,
  },
  // Official Circle USDCx on Stacks Mainnet
  usdcxToken: {
    address: 'SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE',
    contractName: 'usdcx',
    chain: 'stacks' as const,
    tokenName: 'usdcx-token',
  },
  // Ethereum USDC (mainnet)
  ethUsdc: {
    address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    chain: 'ethereum',
  },
  // Circle xReserve on Ethereum Mainnet
  xReserve: {
    address: '0x8888888199b2Df864bf678259607d6D5EBb4e3Ce',
    chain: 'ethereum',
  },
  // Stacks Domain ID for xReserve
  stacksDomainId: 10003,
};

// Testnet addresses (Official Circle USDCx on Testnet)
const TESTNET_CONTRACTS = {
  vaultManager: {
    address: 'ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5',
    contractName: 'lending-pool-v7',
    chain: 'stacks' as const,
  },
  lendingPool: {
    address: 'ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5',
    contractName: 'lending-pool-v7',
    chain: 'stacks' as const,
  },
  // Official Circle USDCx on Stacks Testnet
  usdcxToken: {
    address: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
    contractName: 'usdcx',
    chain: 'stacks' as const,
    tokenName: 'usdcx-token',
  },
  // Ethereum USDC on Sepolia
  ethUsdc: {
    address: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
    chain: 'ethereum',
  },
  // Circle xReserve on Ethereum Sepolia
  xReserve: {
    address: '0x008888878f94C0d87defdf0B07f46B93C1934442',
    chain: 'ethereum',
  },
  // Stacks Domain ID for xReserve (same for testnet)
  stacksDomainId: 10003,
};

// Devnet addresses (Clarinet devnet - uses custom token for local testing)
const DEVNET_CONTRACTS = {
  vaultManager: {
    address: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
    contractName: 'lending-pool-v6',
    chain: 'stacks' as const,
  },
  lendingPool: {
    address: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
    contractName: 'lending-pool-v6',
    chain: 'stacks' as const,
  },
  // Custom USDCx for devnet local testing only
  usdcxToken: {
    address: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
    contractName: 'usdcx-token-v3',
    chain: 'stacks' as const,
    tokenName: 'usdcx',
  },
  // Ethereum USDC on Sepolia (for devnet testing)
  ethUsdc: {
    address: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
    chain: 'ethereum',
  },
  xReserve: {
    address: '0x008888878f94C0d87defdf0B07f46B93C1934442',
    chain: 'ethereum',
  },
  stacksDomainId: 10003,
};

// Select contracts based on network
const STACKS_CONTRACTS = NETWORK === 'mainnet' 
  ? MAINNET_CONTRACTS 
  : NETWORK === 'testnet' 
    ? TESTNET_CONTRACTS 
    : DEVNET_CONTRACTS;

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
    contractAddress: STACKS_CONTRACTS.ethUsdc.address,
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
  // Testnet price feed IDs (from Pyth Hermes API)
  testnet: {
    BTC: '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
    ETH: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
    SOL: '0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d',
    STX: '0xec7a775f46379b5e943c3526b1c8d54cd49749176b0b98e02dde68d1bd335c17',
    USDC: '0xeaa020c61cc479712813461ce153894a96a6c003d9c934c8987f16a96de6c5c5',
  },
  // Mainnet price feed IDs (from Pyth Hermes API)
  mainnet: {
    BTC: '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
    ETH: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
    SOL: '0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d',
    STX: '0xec7a775f46379b5e943c3526b1c8d54cd49749176b0b98e02dde68d1bd335c17',
    USDC: '0xeaa020c61cc479712813461ce153894a96a6c003d9c934c8987f16a96de6c5c5',
  },
  devnet: {
    BTC: '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
    ETH: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
    SOL: '0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d',
    STX: '0xec7a775f46379b5e943c3526b1c8d54cd49749176b0b98e02dde68d1bd335c17',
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
    vaultManager: STACKS_CONTRACTS.vaultManager,
    lendingPool: STACKS_CONTRACTS.lendingPool,
    usdcxToken: STACKS_CONTRACTS.usdcxToken,
  },
  oracles: {
    pyth: {
      endpoint: NETWORK === 'mainnet'
        ? 'https://hermes.pyth.network'
        : 'https://hermes.pyth.network', // Use production endpoint for all (beta is deprecated)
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

// ============ xReserve Bridge Configuration ============

/**
 * Get xReserve bridge configuration for current network
 */
export function getXReserveConfig() {
  return {
    xReserveAddress: STACKS_CONTRACTS.xReserve.address,
    usdcAddress: STACKS_CONTRACTS.ethUsdc.address,
    stacksDomainId: STACKS_CONTRACTS.stacksDomainId,
    network: NETWORK,
  };
}

/**
 * Get official USDCx token configuration
 */
export function getUSDCxConfig() {
  return {
    address: STACKS_CONTRACTS.usdcxToken.address,
    contractName: STACKS_CONTRACTS.usdcxToken.contractName,
    tokenName: STACKS_CONTRACTS.usdcxToken.tokenName,
    fullContractId: `${STACKS_CONTRACTS.usdcxToken.address}.${STACKS_CONTRACTS.usdcxToken.contractName}`,
  };
}

// Export contract configurations for direct access
export const XRESERVE_CONFIG = {
  mainnet: {
    xReserveAddress: '0x8888888199b2Df864bf678259607d6D5EBb4e3Ce' as const,
    usdcAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as const,
    stacksDomainId: 10003,
  },
  testnet: {
    xReserveAddress: '0x008888878f94C0d87defdf0B07f46B93C1934442' as const,
    usdcAddress: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as const,
    stacksDomainId: 10003,
  },
};

export const USDCX_CONTRACTS = {
  mainnet: {
    address: 'SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE',
    contractName: 'usdcx',
    tokenName: 'usdcx-token',
  },
  testnet: {
    address: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
    contractName: 'usdcx',
    tokenName: 'usdcx-token',
  },
};
