/**
 * Price Keeper Script
 * Fetches prices from Pyth Hermes and updates the lending pool contract
 * 
 * Usage:
 *   npx tsx scripts/price-keeper.ts
 *   
 * Environment variables:
 *   STACKS_PRIVATE_KEY - Private key for the contract owner
 *   NETWORK - 'testnet' or 'mainnet' (default: testnet)
 */

import {
  makeContractCall,
  broadcastTransaction,
  uintCV,
  AnchorMode,
  PostConditionMode,
} from '@stacks/transactions';
import { STACKS_TESTNET, STACKS_MAINNET } from '@stacks/network';

// Configuration
const NETWORK = process.env.NETWORK || 'testnet';
const PRIVATE_KEY = process.env.STACKS_PRIVATE_KEY || '';

// Contract addresses
const CONTRACTS = {
  testnet: {
    address: 'ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5',
    contractName: 'lending-pool-v7',
  },
  mainnet: {
    address: 'SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE',
    contractName: 'lending-pool-v1',
  },
};

// Pyth price feed IDs
const PYTH_PRICE_FEEDS = {
  BTC: '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
  ETH: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
  SOL: '0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d',
  STX: '0xec7a775f46379b5e943c3526b1c8d54cd49749176b0b98e02dde68d1bd335c17',
};

const PYTH_HERMES_URL = 'https://hermes.pyth.network';

interface PythPrice {
  id: string;
  price: {
    price: string;
    conf: string;
    expo: number;
    publish_time: number;
  };
}

/**
 * Fetch prices from Pyth Hermes API
 */
async function fetchPythPrices(): Promise<Map<string, number>> {
  const priceMap = new Map<string, number>();
  
  try {
    const feedIds = Object.values(PYTH_PRICE_FEEDS).join(',');
    const url = `${PYTH_HERMES_URL}/api/latest_price_feeds?ids[]=${feedIds.replace(/,/g, '&ids[]=')}`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Pyth API error: ${response.status}`);
    }
    
    const data: PythPrice[] = await response.json();
    
    for (const feed of data) {
      const symbol = Object.entries(PYTH_PRICE_FEEDS).find(
        ([, id]) => id === `0x${feed.id}`
      )?.[0];
      
      if (symbol) {
        // Convert to micro-USD (6 decimals)
        const rawPrice = parseInt(feed.price.price);
        const expo = feed.price.expo;
        const priceUSD = rawPrice * Math.pow(10, expo);
        const priceMicroUSD = Math.floor(priceUSD * 1_000_000);
        
        priceMap.set(symbol, priceMicroUSD);
        console.log(`  ${symbol}: $${priceUSD.toFixed(2)} (${priceMicroUSD} micro-USD)`);
      }
    }
  } catch (error) {
    console.error('Error fetching Pyth prices:', error);
    
    // Fallback to approximate prices if Pyth fails
    console.log('Using fallback prices...');
    priceMap.set('BTC', 97500_000_000); // $97,500
    priceMap.set('ETH', 3200_000_000);  // $3,200
    priceMap.set('SOL', 185_000_000);   // $185
    priceMap.set('STX', 1_850_000);     // $1.85
  }
  
  return priceMap;
}

/**
 * Update prices in the lending pool contract
 */
async function updateContractPrices(prices: Map<string, number>): Promise<string | null> {
  if (!PRIVATE_KEY) {
    console.error('Error: STACKS_PRIVATE_KEY environment variable not set');
    console.log('\nTo set up price updates:');
    console.log('1. Export your contract owner private key');
    console.log('2. Run: STACKS_PRIVATE_KEY=your_key npx tsx scripts/price-keeper.ts');
    return null;
  }
  
  const contract = CONTRACTS[NETWORK as keyof typeof CONTRACTS];
  const network = NETWORK === 'mainnet' ? STACKS_MAINNET : STACKS_TESTNET;
  
  const btcPrice = prices.get('BTC') || 0;
  const ethPrice = prices.get('ETH') || 0;
  const solPrice = prices.get('SOL') || 0;
  const stxPrice = prices.get('STX') || 0;
  
  console.log('\nUpdating contract prices...');
  console.log(`  Contract: ${contract.address}.${contract.contractName}`);
  console.log(`  Network: ${NETWORK}`);
  
  try {
    const txOptions = {
      contractAddress: contract.address,
      contractName: contract.contractName,
      functionName: 'update-prices',
      functionArgs: [
        uintCV(BigInt(btcPrice)),
        uintCV(BigInt(ethPrice)),
        uintCV(BigInt(solPrice)),
        uintCV(BigInt(stxPrice)),
      ],
      senderKey: PRIVATE_KEY,
      network,
      anchorMode: AnchorMode.Any,
      postConditionMode: PostConditionMode.Allow,
      fee: 10000n, // 0.01 STX fee
    };
    
    const transaction = await makeContractCall(txOptions);
    const broadcastResponse = await broadcastTransaction({ transaction, network });
    
    if ('error' in broadcastResponse) {
      console.error('Broadcast error:', broadcastResponse.error);
      return null;
    }
    
    console.log(`\n✅ Price update transaction submitted!`);
    console.log(`   TX ID: ${broadcastResponse.txid}`);
    console.log(`   Explorer: https://explorer.hiro.so/txid/${broadcastResponse.txid}?chain=${NETWORK}`);
    
    return broadcastResponse.txid;
  } catch (error) {
    console.error('Error updating prices:', error);
    return null;
  }
}

/**
 * Main function - can be run once or in a loop
 */
async function main() {
  console.log('🔄 RelayFall Price Keeper');
  console.log('========================\n');
  console.log(`Network: ${NETWORK}`);
  console.log(`Time: ${new Date().toISOString()}\n`);
  
  // Fetch prices
  console.log('Fetching prices from Pyth...');
  const prices = await fetchPythPrices();
  
  if (prices.size === 0) {
    console.error('No prices fetched, aborting update');
    process.exit(1);
  }
  
  // Update contract
  const txId = await updateContractPrices(prices);
  
  if (!txId) {
    console.log('\n⚠️  Price update skipped (no private key or error)');
    console.log('Prices fetched but not submitted to contract.');
  }
  
  console.log('\n✅ Done!');
}

// Run with optional loop
const LOOP_INTERVAL = parseInt(process.env.LOOP_INTERVAL || '0');

if (LOOP_INTERVAL > 0) {
  console.log(`Running in loop mode (every ${LOOP_INTERVAL}ms)...\n`);
  setInterval(main, LOOP_INTERVAL);
  main(); // Run immediately first
} else {
  main().catch(console.error);
}
