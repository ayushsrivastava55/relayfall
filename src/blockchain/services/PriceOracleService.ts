/**
 * Price Oracle Service
 * Integrates with Pyth Network for real-time price feeds
 */

import { PythHttpClient, getPythProgramKeyForCluster } from '@pythnetwork/pyth-evm-js';
import { Connection } from '@solana/web3.js';
import type { PriceData, CollateralAsset } from '@/types';
import { APP_CONFIG, COLLATERAL_ASSETS } from '@/config';

export class PriceOracleService {
  private pythClient: PythHttpClient | null = null;
  private solanaConnection: Connection | null = null;
  private prices: Map<string, PriceData> = new Map();
  private updateInterval: NodeJS.Timeout | null = null;
  private listeners: Set<(prices: Map<string, PriceData>) => void> = new Set();

  constructor() {
    this.initialize();
  }

  /**
   * Initialize Pyth client
   */
  private async initialize() {
    try {
      // Initialize Pyth HTTP client
      this.pythClient = new PythHttpClient(
        APP_CONFIG.oracles.pyth.endpoint,
        console
      );

      // Initialize Solana connection for Pyth program
      const cluster = APP_CONFIG.network === 'mainnet' ? 'mainnet-beta' : 'devnet';
      const pythProgramKey = getPythProgramKeyForCluster(cluster);
      this.solanaConnection = new Connection(
        APP_CONFIG.network === 'mainnet'
          ? 'https://api.mainnet-beta.solana.com'
          : 'https://api.devnet.solana.com',
        'confirmed'
      );

      // Start price updates
      this.startPriceUpdates();

      console.log('Price oracle initialized');
    } catch (error) {
      console.error('Error initializing price oracle:', error);
    }
  }

  /**
   * Start periodic price updates
   */
  private startPriceUpdates() {
    // Update prices every 3 seconds
    this.updatePrices(); // Initial update
    this.updateInterval = setInterval(() => {
      this.updatePrices();
    }, 3000);
  }

  /**
   * Stop price updates
   */
  stopPriceUpdates() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  /**
   * Update prices from Pyth Network
   */
  private async updatePrices() {
    try {
      if (!this.pythClient) {
        return;
      }

      const feedIds = Object.values(APP_CONFIG.oracles.pyth.priceFeedIds);
      const data = await this.pythClient.getLatestPriceFeeds(feedIds);

      const newPrices = new Map<string, PriceData>();

      data.forEach((priceFeed) => {
        const price = priceFeed.getPriceUnchecked();
        const priceData: PriceData = {
          symbol: this.getSymbolFromFeedId(priceFeed.id),
          price: price.price / (10 ** price.exponent),
          timestamp: price.publishTime * 1000,
          change24h: 0, // Would need historical data for this
        };

        newPrices.set(priceData.symbol, priceData);
      });

      // Update prices
      this.prices = newPrices;

      // Notify listeners
      this.listeners.forEach((listener) => {
        listener(newPrices);
      });

    } catch (error) {
      console.error('Error updating prices:', error);
    }
  }

  /**
   * Get price for a specific asset
   */
  getPrice(symbol: string): number {
    const priceData = this.prices.get(symbol);
    return priceData?.price || 0;
  }

  /**
   * Get price data for a specific asset
   */
  getPriceData(symbol: string): PriceData | undefined {
    return this.prices.get(symbol);
  }

  /**
   * Get all current prices
   */
  getAllPrices(): Map<string, PriceData> {
    return this.prices;
  }

  /**
   * Subscribe to price updates
   */
  subscribe(callback: (prices: Map<string, PriceData>) => void): () => void {
    this.listeners.add(callback);

    // Return unsubscribe function
    return () => {
      this.listeners.delete(callback);
    };
  }

  /**
   * Get collateral asset with current price
   */
  getCollateralAssetWithPrice(symbol: string): CollateralAsset | undefined {
    const asset = COLLATERAL_ASSETS.find(a => a.symbol === symbol);
    if (!asset) {
      return undefined;
    }

    const currentPrice = this.getPrice(symbol);
    return {
      ...asset,
      price: currentPrice,
    };
  }

  /**
   * Get all collateral assets with current prices
   */
  getAllCollateralAssetsWithPrices(): CollateralAsset[] {
    return COLLATERAL_ASSETS.map(asset => ({
      ...asset,
      price: this.getPrice(asset.symbol),
    }));
  }

  /**
   * Calculate collateral value in USD
   */
  calculateCollateralValue(
    symbol: string,
    amount: number
  ): number {
    const price = this.getPrice(symbol);
    return price * amount;
  }

  /**
   * Calculate max borrowable amount
   */
  calculateMaxBorrow(
    symbol: string,
    collateralAmount: number
  ): number {
    const asset = COLLATERAL_ASSETS.find(a => a.symbol === symbol);
    if (!asset) {
      return 0;
    }

    const collateralValue = this.calculateCollateralValue(symbol, collateralAmount);
    return collateralValue * (asset.ltv / 100);
  }

  /**
   * Calculate health factor
   */
  calculateHealthFactor(
    collateralSymbol: string,
    collateralAmount: number,
    borrowAmount: number
  ): number {
    if (borrowAmount === 0) {
      return 0;
    }

    const maxBorrow = this.calculateMaxBorrow(collateralSymbol, collateralAmount);
    if (maxBorrow === 0) {
      return 0;
    }

    return maxBorrow / borrowAmount;
  }

  /**
   * Map feed ID to symbol
   */
  private getSymbolFromFeedId(feedId: string): string {
    const entries = Object.entries(APP_CONFIG.oracles.pyth.priceFeedIds);
    const entry = entries.find(([_, id]) => id === feedId);
    return entry?.[0] || '';
  }

  /**
   * Check if price is stale (older than 60 seconds)
   */
  isPriceStale(symbol: string): boolean {
    const priceData = this.prices.get(symbol);
    if (!priceData) {
      return true;
    }

    const age = Date.now() - priceData.timestamp;
    return age > 60000; // 60 seconds
  }

  /**
   * Get price update status
   */
  getStatus(): {
    isConnected: boolean;
    lastUpdate: number;
    pricesCount: number;
  } {
    const pricesArray = Array.from(this.prices.values());
    const lastUpdate = pricesArray.length > 0
      ? Math.max(...pricesArray.map(p => p.timestamp))
      : 0;

    return {
      isConnected: this.pythClient !== null,
      lastUpdate,
      pricesCount: this.prices.size,
    };
  }
}

// Export singleton instance
export const priceOracleService = new PriceOracleService();
