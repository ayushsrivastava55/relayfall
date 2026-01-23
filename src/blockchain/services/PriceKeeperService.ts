/**
 * Price Keeper Service
 * Fetches prices from Pyth Hermes and updates the on-chain lending pool contract
 * 
 * This service acts as an oracle keeper that:
 * 1. Periodically fetches prices from Pyth Hermes API
 * 2. Submits price updates to the lending pool contract
 * 3. Ensures prices are fresh for borrowing/liquidation operations
 */

import { pythHermesService, PYTH_PRICE_FEED_IDS } from './PythHermesService';
import { APP_CONFIG } from '@/config';
import { 
  makeContractCall, 
  broadcastTransaction,
  AnchorMode,
  PostConditionMode,
  uintCV,
  stringAsciiCV,
} from '@stacks/transactions';
import { getStacksNetwork } from '@/blockchain/stacks/clarity';

export interface PriceUpdate {
  symbol: string;
  price: number;
  priceScaled: bigint;
  timestamp: number;
  source: 'pyth' | 'fallback';
}

export class PriceKeeperService {
  private isRunning: boolean = false;
  private updateInterval: NodeJS.Timeout | null = null;
  private lastUpdate: Map<string, number> = new Map();
  private priceListeners: Set<(prices: Map<string, PriceUpdate>) => void> = new Set();
  private currentPrices: Map<string, PriceUpdate> = new Map();

  constructor() {
    // Initialize with fallback prices
    this.initializeFallbackPrices();
  }

  /**
   * Initialize with fallback prices (for devnet or when Pyth is unavailable)
   */
  private initializeFallbackPrices(): void {
    const fallbackPrices: Record<string, number> = {
      BTC: 97500,
      ETH: 3200,
      SOL: 185,
      STX: 1.85,
    };

    Object.entries(fallbackPrices).forEach(([symbol, price]) => {
      this.currentPrices.set(symbol, {
        symbol,
        price,
        priceScaled: BigInt(Math.floor(price * 1_000_000)),
        timestamp: Date.now(),
        source: 'fallback',
      });
    });
  }

  /**
   * Start the price keeper service
   */
  start(intervalMs: number = 10000): void {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('Price Keeper Service started');

    // Initial price fetch
    this.updatePrices();

    // Start periodic updates
    this.updateInterval = setInterval(() => {
      this.updatePrices();
    }, intervalMs);
  }

  /**
   * Stop the price keeper service
   */
  stop(): void {
    this.isRunning = false;
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    console.log('Price Keeper Service stopped');
  }

  /**
   * Fetch and update all prices
   */
  async updatePrices(): Promise<void> {
    const symbols = Object.keys(PYTH_PRICE_FEED_IDS) as (keyof typeof PYTH_PRICE_FEED_IDS)[];

    for (const symbol of symbols) {
      if (symbol === 'USDC') continue; // Skip USDC, always $1

      try {
        const pythPrice = await pythHermesService.fetchPrice(symbol);
        
        if (pythPrice && pythPrice.price > 0) {
          const priceUpdate: PriceUpdate = {
            symbol,
            price: pythPrice.price,
            priceScaled: BigInt(Math.floor(pythPrice.price * 1_000_000)),
            timestamp: pythPrice.publishTime * 1000,
            source: 'pyth',
          };

          this.currentPrices.set(symbol, priceUpdate);
          this.lastUpdate.set(symbol, Date.now());

          console.log(`[PriceKeeper] ${symbol}: $${pythPrice.price.toFixed(2)} (Pyth)`);
        }
      } catch (error) {
        console.warn(`[PriceKeeper] Failed to fetch ${symbol} from Pyth, using fallback`);
        // Keep existing price or use fallback
      }
    }

    // Notify listeners
    this.notifyListeners();
  }

  /**
   * Get current price for a symbol
   */
  getPrice(symbol: string): number {
    const priceUpdate = this.currentPrices.get(symbol);
    return priceUpdate?.price || 0;
  }

  /**
   * Get scaled price for contract (6 decimals)
   */
  getPriceScaled(symbol: string): bigint {
    const priceUpdate = this.currentPrices.get(symbol);
    return priceUpdate?.priceScaled || BigInt(0);
  }

  /**
   * Get all current prices
   */
  getAllPrices(): Map<string, PriceUpdate> {
    return new Map(this.currentPrices);
  }

  /**
   * Subscribe to price updates
   */
  subscribe(callback: (prices: Map<string, PriceUpdate>) => void): () => void {
    this.priceListeners.add(callback);
    // Immediately call with current prices
    callback(this.getAllPrices());
    
    return () => {
      this.priceListeners.delete(callback);
    };
  }

  /**
   * Notify all listeners of price updates
   */
  private notifyListeners(): void {
    const prices = this.getAllPrices();
    this.priceListeners.forEach(listener => {
      try {
        listener(prices);
      } catch (error) {
        console.error('[PriceKeeper] Error in price listener:', error);
      }
    });
  }

  /**
   * Check if a price is stale
   */
  isPriceStale(symbol: string, maxAgeMs: number = 120000): boolean {
    const lastUpdateTime = this.lastUpdate.get(symbol);
    if (!lastUpdateTime) return true;
    return Date.now() - lastUpdateTime > maxAgeMs;
  }

  /**
   * Push prices to on-chain contract
   * This is called by the keeper to update contract prices
   */
  async pushPricesToContract(senderKey: string): Promise<string | null> {
    try {
      const btcPrice = this.getPriceScaled('BTC');
      const ethPrice = this.getPriceScaled('ETH');
      const solPrice = this.getPriceScaled('SOL');
      const stxPrice = this.getPriceScaled('STX');

      if (btcPrice === BigInt(0) || ethPrice === BigInt(0)) {
        console.warn('[PriceKeeper] Missing prices, skipping contract update');
        return null;
      }

      const network = getStacksNetwork();
      const lendingPool = APP_CONFIG.contracts.lendingPool;

      const txOptions = {
        contractAddress: lendingPool.address,
        contractName: lendingPool.contractName,
        functionName: 'update-prices',
        functionArgs: [
          uintCV(btcPrice),
          uintCV(ethPrice),
          uintCV(solPrice),
          uintCV(stxPrice),
        ],
        senderKey,
        network,
        anchorMode: AnchorMode.Any,
        postConditionMode: PostConditionMode.Allow,
        fee: BigInt(10000),
      };

      const transaction = await makeContractCall(txOptions);
      const broadcastResponse = await broadcastTransaction({ transaction, network });

      if ('error' in broadcastResponse) {
        console.error('[PriceKeeper] Failed to broadcast:', broadcastResponse.error);
        return null;
      }

      console.log('[PriceKeeper] Price update tx:', broadcastResponse.txid);
      return broadcastResponse.txid;
    } catch (error) {
      console.error('[PriceKeeper] Error pushing prices to contract:', error);
      return null;
    }
  }

  /**
   * Get price update status
   */
  getStatus(): {
    isRunning: boolean;
    lastUpdateTimes: Record<string, number>;
    prices: Record<string, { price: number; source: string }>;
  } {
    const lastUpdateTimes: Record<string, number> = {};
    const prices: Record<string, { price: number; source: string }> = {};

    this.currentPrices.forEach((update, symbol) => {
      prices[symbol] = { price: update.price, source: update.source };
    });

    this.lastUpdate.forEach((time, symbol) => {
      lastUpdateTimes[symbol] = time;
    });

    return {
      isRunning: this.isRunning,
      lastUpdateTimes,
      prices,
    };
  }
}

// Export singleton instance
export const priceKeeperService = new PriceKeeperService();
