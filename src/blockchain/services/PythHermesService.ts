/**
 * Pyth Hermes Service
 * Fetches real-time price updates (VAA) from Pyth's Hermes API
 * 
 * Pyth uses a pull-based oracle model where:
 * 1. Frontend fetches VAA (Verified Action Approval) from Hermes
 * 2. VAA is passed to the Clarity contract for price verification
 * 3. Contract validates and uses the price
 * 
 * @see https://docs.stacks.co/more-guides/price-oracles/pyth
 */

import { APP_CONFIG } from '@/config';

// Pyth Price Feed IDs for Stacks
// These are the official Pyth price feed IDs
export const PYTH_PRICE_FEED_IDS = {
  BTC: '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
  ETH: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
  SOL: '0xef0d8b6fda2ceba41e15d5453645d959df9d2066f8b59d56d80337df8ea857d1',
  STX: '0xec7a775f46379b5e943c3526b1c8d54cd49749176b0b98e02dde68d1bd335c17',
  USDC: '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a',
} as const;

// Pyth Oracle contract addresses on Stacks
export const PYTH_CONTRACTS = {
  mainnet: {
    oracle: 'SP1CGXWEAMG6P6FT04W66NVGJ7PQWMDAC19R7PJ0Y.pyth-oracle-v4',
    storage: 'SP1CGXWEAMG6P6FT04W66NVGJ7PQWMDAC19R7PJ0Y.pyth-store-v2',
    decoder: 'SP1CGXWEAMG6P6FT04W66NVGJ7PQWMDAC19R7PJ0Y.pyth-pnau-decoder-v2',
    wormhole: 'SP1CGXWEAMG6P6FT04W66NVGJ7PQWMDAC19R7PJ0Y.wormhole-core-v2',
  },
  testnet: {
    oracle: 'ST1CGXWEAMG6P6FT04W66NVGJ7PQWMDAC19F5RYFV.pyth-oracle-v4',
    storage: 'ST1CGXWEAMG6P6FT04W66NVGJ7PQWMDAC19F5RYFV.pyth-store-v2',
    decoder: 'ST1CGXWEAMG6P6FT04W66NVGJ7PQWMDAC19F5RYFV.pyth-pnau-decoder-v2',
    wormhole: 'ST1CGXWEAMG6P6FT04W66NVGJ7PQWMDAC19F5RYFV.wormhole-core-v2',
  },
} as const;

export interface PythPriceData {
  id: string;
  price: {
    price: string;
    conf: string;
    expo: number;
    publish_time: number;
  };
  ema_price: {
    price: string;
    conf: string;
    expo: number;
    publish_time: number;
  };
}

export interface PythVaaResponse {
  binary: {
    encoding: string;
    data: string[];
  };
  parsed: PythPriceData[];
}

export interface FormattedPrice {
  symbol: string;
  price: number;
  confidence: number;
  expo: number;
  publishTime: number;
  vaaHex: string;
}

export class PythHermesService {
  private hermesEndpoint: string;
  private priceCache: Map<string, FormattedPrice> = new Map();
  private vaaCache: Map<string, string> = new Map();
  private updateInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Use beta endpoint for testnet, main endpoint for mainnet
    this.hermesEndpoint = APP_CONFIG.network === 'mainnet'
      ? 'https://hermes.pyth.network'
      : 'https://hermes-beta.pyth.network';
  }

  /**
   * Start periodic price updates
   */
  startPriceUpdates(intervalMs: number = 5000): void {
    this.fetchAllPrices(); // Initial fetch
    this.updateInterval = setInterval(() => {
      this.fetchAllPrices();
    }, intervalMs);
  }

  /**
   * Stop periodic price updates
   */
  stopPriceUpdates(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  /**
   * Fetch latest prices for all supported assets
   */
  async fetchAllPrices(): Promise<Map<string, FormattedPrice>> {
    const symbols = Object.keys(PYTH_PRICE_FEED_IDS) as (keyof typeof PYTH_PRICE_FEED_IDS)[];
    
    for (const symbol of symbols) {
      try {
        const price = await this.fetchPrice(symbol);
        if (price) {
          this.priceCache.set(symbol, price);
        }
      } catch (error) {
        console.error(`Error fetching price for ${symbol}:`, error);
      }
    }
    
    return this.priceCache;
  }

  /**
   * Fetch latest price and VAA for a specific asset
   */
  async fetchPrice(symbol: keyof typeof PYTH_PRICE_FEED_IDS): Promise<FormattedPrice | null> {
    const feedId = PYTH_PRICE_FEED_IDS[symbol];
    
    try {
      // Fetch latest VAA from Hermes
      const response = await fetch(
        `${this.hermesEndpoint}/v2/updates/price/latest?ids[]=${feedId}&encoding=hex&parsed=true`
      );
      
      if (!response.ok) {
        throw new Error(`Hermes API error: ${response.status}`);
      }
      
      const data: PythVaaResponse = await response.json();
      
      if (!data.parsed || data.parsed.length === 0) {
        throw new Error(`No price data for ${symbol}`);
      }
      
      const priceData = data.parsed[0];
      const vaaHex = data.binary.data[0];
      
      // Store VAA for contract calls
      this.vaaCache.set(symbol, vaaHex);
      
      // Calculate actual price from fixed-point representation
      const rawPrice = BigInt(priceData.price.price);
      const expo = priceData.price.expo;
      const price = Number(rawPrice) * Math.pow(10, expo);
      
      const rawConf = BigInt(priceData.price.conf);
      const confidence = Number(rawConf) * Math.pow(10, expo);
      
      const formattedPrice: FormattedPrice = {
        symbol,
        price,
        confidence,
        expo,
        publishTime: priceData.price.publish_time,
        vaaHex,
      };
      
      return formattedPrice;
    } catch (error) {
      console.error(`Error fetching Pyth price for ${symbol}:`, error);
      return null;
    }
  }

  /**
   * Get cached price for an asset
   */
  getPrice(symbol: string): number {
    const cachedPrice = this.priceCache.get(symbol);
    return cachedPrice?.price || 0;
  }

  /**
   * Get cached VAA hex for an asset (for contract calls)
   */
  getVaaHex(symbol: string): string | null {
    return this.vaaCache.get(symbol) || null;
  }

  /**
   * Get all cached prices
   */
  getAllPrices(): Map<string, FormattedPrice> {
    return this.priceCache;
  }

  /**
   * Fetch VAA for multiple price feeds (for batch updates)
   */
  async fetchMultipleVaas(symbols: (keyof typeof PYTH_PRICE_FEED_IDS)[]): Promise<string | null> {
    const feedIds = symbols.map(s => PYTH_PRICE_FEED_IDS[s]);
    
    try {
      const idsParam = feedIds.map(id => `ids[]=${id}`).join('&');
      const response = await fetch(
        `${this.hermesEndpoint}/v2/updates/price/latest?${idsParam}&encoding=hex&parsed=true`
      );
      
      if (!response.ok) {
        throw new Error(`Hermes API error: ${response.status}`);
      }
      
      const data: PythVaaResponse = await response.json();
      
      // Return the combined VAA for all feeds
      if (data.binary.data.length > 0) {
        return data.binary.data[0];
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching multiple VAAs:', error);
      return null;
    }
  }

  /**
   * Get Pyth contract addresses for current network
   */
  getPythContracts() {
    return PYTH_CONTRACTS[APP_CONFIG.network === 'mainnet' ? 'mainnet' : 'testnet'];
  }

  /**
   * Convert VAA hex to buffer for Clarity contract call
   */
  vaaHexToBuffer(vaaHex: string): Uint8Array {
    // Remove 0x prefix if present
    const hex = vaaHex.startsWith('0x') ? vaaHex.slice(2) : vaaHex;
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
    }
    return bytes;
  }

  /**
   * Format price for display (USD)
   */
  formatPriceUSD(symbol: string): string {
    const price = this.getPrice(symbol);
    if (price === 0) return '$0.00';
    
    if (price >= 1000) {
      return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else if (price >= 1) {
      return `$${price.toFixed(2)}`;
    } else {
      return `$${price.toFixed(4)}`;
    }
  }

  /**
   * Check if price is stale (older than threshold)
   */
  isPriceStale(symbol: string, maxAgeSeconds: number = 60): boolean {
    const cachedPrice = this.priceCache.get(symbol);
    if (!cachedPrice) return true;
    
    const age = Math.floor(Date.now() / 1000) - cachedPrice.publishTime;
    return age > maxAgeSeconds;
  }

  /**
   * Get price feed ID for a symbol
   */
  getPriceFeedId(symbol: keyof typeof PYTH_PRICE_FEED_IDS): string {
    return PYTH_PRICE_FEED_IDS[symbol];
  }
}

// Export singleton instance
export const pythHermesService = new PythHermesService();
