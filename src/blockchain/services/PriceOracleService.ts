/**
 * Price Oracle Service
 * Integrates with Pyth Hermes for real-time asset pricing
 * 
 * Uses the PriceKeeperService as the primary price source
 * Falls back to on-chain prices if Pyth is unavailable
 */

import type { PriceData, CollateralAsset } from '@/types';
import { fetchCallReadOnlyFunction, stringAsciiCV } from '@stacks/transactions';
import { APP_CONFIG, COLLATERAL_ASSETS } from '@/config';
import { decodeReadOnlyResult, getStacksNetwork, padSymbol } from '@/blockchain/stacks/clarity';
import { priceKeeperService, type PriceUpdate } from './PriceKeeperService';

export class PriceOracleService {
  private prices: Map<string, PriceData> = new Map();
  private ltvs: Map<string, number> = new Map();
  private updateInterval: NodeJS.Timeout | null = null;
  private listeners: Set<(prices: Map<string, PriceData>) => void> = new Set();
  private usePythPrices: boolean = true;

  constructor() {
    this.initialize();
  }

  /**
   * Initialize price oracle
   */
  private async initialize() {
    try {
      // Initialize LTV values
      this.initializeLtvs();
      
      // Subscribe to price keeper updates
      priceKeeperService.subscribe((pythPrices) => {
        this.handlePythPriceUpdate(pythPrices);
      });

      // Start price keeper service
      priceKeeperService.start(5000); // Update every 5 seconds

      // Also start on-chain price updates as fallback
      this.startPriceUpdates();

      console.log('Price oracle initialized with Pyth integration');
    } catch (error) {
      console.error('Error initializing price oracle:', error);
    }
  }

  /**
   * Initialize LTV values for each collateral type
   */
  private initializeLtvs(): void {
    this.ltvs.set('BTC', 75);
    this.ltvs.set('ETH', 80);
    this.ltvs.set('SOL', 70);
    this.ltvs.set('STX', 65);
  }

  /**
   * Handle price updates from Pyth keeper
   */
  private handlePythPriceUpdate(pythPrices: Map<string, PriceUpdate>): void {
    if (!this.usePythPrices) return;

    const newPrices = new Map<string, PriceData>();

    pythPrices.forEach((update, symbol) => {
      if (update.price > 0) {
        newPrices.set(symbol, {
          symbol,
          price: update.price,
          timestamp: update.timestamp,
          change24h: 0,
        });
      }
    });

    if (newPrices.size > 0) {
      this.prices = newPrices;
      this.notifyListeners();
    }
  }

  /**
   * Notify all price listeners
   */
  private notifyListeners(): void {
    this.listeners.forEach((listener) => {
      try {
        listener(this.prices);
      } catch (error) {
        console.error('Error in price listener:', error);
      }
    });
  }

  /**
   * Start periodic price updates (fallback to on-chain)
   */
  private startPriceUpdates() {
    // Update from on-chain every 30 seconds as fallback
    this.updateInterval = setInterval(() => {
      if (!this.usePythPrices) {
        this.updatePricesFromChain();
      }
    }, 30000);
  }

  /**
   * Stop price updates
   */
  stopPriceUpdates() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    priceKeeperService.stop();
  }

  /**
   * Update prices from on-chain read-only calls (fallback)
   */
  private async updatePricesFromChain() {
    try {
      const newPrices = new Map<string, PriceData>();

      const network = getStacksNetwork();
      const contract = APP_CONFIG.contracts.lendingPool;

      for (const asset of COLLATERAL_ASSETS) {
        try {
          const priceResult = await fetchCallReadOnlyFunction({
            contractAddress: contract.address,
            contractName: contract.contractName,
            functionName: 'get-asset-price',
            functionArgs: [stringAsciiCV(padSymbol(asset.symbol))],
            network,
            senderAddress: contract.address,
          });

          const ltvResult = await fetchCallReadOnlyFunction({
            contractAddress: contract.address,
            contractName: contract.contractName,
            functionName: 'get-asset-ltv',
            functionArgs: [stringAsciiCV(padSymbol(asset.symbol))],
            network,
            senderAddress: contract.address,
          });

          const rawPrice = decodeReadOnlyResult(priceResult) as bigint;
          const rawLtv = decodeReadOnlyResult(ltvResult) as bigint;
          
          if (rawPrice > BigInt(0)) {
            const priceData: PriceData = {
              symbol: asset.symbol,
              price: Number(rawPrice) / 1_000_000,
              timestamp: Date.now(),
              change24h: 0,
            };
            newPrices.set(asset.symbol, priceData);
          }
          
          if (rawLtv > BigInt(0)) {
            this.ltvs.set(asset.symbol, Number(rawLtv) / 100);
          }
        } catch (err) {
          // Individual asset fetch failed, continue with others
          console.warn(`Failed to fetch on-chain price for ${asset.symbol}`);
        }
      }

      // Only update if we got some prices
      if (newPrices.size > 0) {
        this.prices = newPrices;
        this.notifyListeners();
      }

    } catch (error) {
      console.error('Error updating prices from chain:', error);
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
      ltv: this.ltvs.get(symbol) ?? asset.ltv,
    };
  }

  /**
   * Get all collateral assets with current prices
   */
  getAllCollateralAssetsWithPrices(): CollateralAsset[] {
    return COLLATERAL_ASSETS.map(asset => ({
      ...asset,
      price: this.getPrice(asset.symbol),
      ltv: this.ltvs.get(asset.symbol) ?? asset.ltv,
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
    const ltv = this.ltvs.get(symbol);
    if (!ltv) {
      return 0;
    }

    const collateralValue = this.calculateCollateralValue(symbol, collateralAmount);
    return collateralValue * (ltv / 100);
  }

  /**
   * Calculate health factor
   * Returns Infinity (represented as large number) when there's no debt
   */
  calculateHealthFactor(
    collateralSymbol: string,
    collateralAmount: number,
    borrowAmount: number
  ): number {
    if (borrowAmount === 0) {
      return Infinity; // No debt = infinite health factor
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
   * Update price for a specific asset (for testing or manual updates)
   */
  updatePrice(symbol: string, price: number): void {
    const priceData: PriceData = {
      symbol,
      price,
      timestamp: Date.now(),
      change24h: 0,
    };

    this.prices.set(symbol, priceData);

    // Notify listeners
    this.listeners.forEach((listener) => {
      listener(this.prices);
    });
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
      isConnected: true, // Simplified - always connected in this version
      lastUpdate,
      pricesCount: this.prices.size,
    };
  }
}

// Export singleton instance
export const priceOracleService = new PriceOracleService();
