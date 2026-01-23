/**
 * Test script for Pyth price fetching
 * Run with: npx ts-node scripts/test-pyth-prices.ts
 */

const PYTH_PRICE_FEED_IDS = {
  BTC: '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43',
  ETH: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
  SOL: '0xef0d8b6fda2ceba41e15d5453645d959df9d2066f8b59d56d80337df8ea857d1',
  STX: '0xec7a775f46379b5e943c3526b1c8d54cd49749176b0b98e02dde68d1bd335c17',
  USDC: '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a',
};

const HERMES_ENDPOINT = 'https://hermes.pyth.network';

interface PythPriceData {
  id: string;
  price: {
    price: string;
    conf: string;
    expo: number;
    publish_time: number;
  };
}

interface PythResponse {
  binary: { data: string[] };
  parsed: PythPriceData[];
}

async function fetchPythPrice(symbol: keyof typeof PYTH_PRICE_FEED_IDS): Promise<void> {
  const feedId = PYTH_PRICE_FEED_IDS[symbol];
  
  try {
    const url = `${HERMES_ENDPOINT}/v2/updates/price/latest?ids[]=${feedId}&encoding=hex&parsed=true`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    
    const data: PythResponse = await response.json();
    
    if (!data.parsed || data.parsed.length === 0) {
      throw new Error('No price data returned');
    }
    
    const priceData = data.parsed[0];
    const rawPrice = BigInt(priceData.price.price);
    const expo = priceData.price.expo;
    const price = Number(rawPrice) * Math.pow(10, expo);
    
    const confidence = Number(BigInt(priceData.price.conf)) * Math.pow(10, expo);
    const publishTime = new Date(priceData.price.publish_time * 1000);
    
    console.log(`\n${symbol}/USD:`);
    console.log(`  Price: $${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`);
    console.log(`  Confidence: ±$${confidence.toFixed(4)}`);
    console.log(`  Published: ${publishTime.toISOString()}`);
    console.log(`  VAA hex length: ${data.binary.data[0]?.length || 0} chars`);
    
  } catch (error) {
    console.error(`Error fetching ${symbol}:`, error);
  }
}

async function main() {
  console.log('='.repeat(50));
  console.log('RelayFall - Pyth Oracle Price Test');
  console.log('='.repeat(50));
  console.log(`Hermes Endpoint: ${HERMES_ENDPOINT}`);
  console.log(`Timestamp: ${new Date().toISOString()}`);
  
  const symbols: (keyof typeof PYTH_PRICE_FEED_IDS)[] = ['BTC', 'ETH', 'SOL', 'STX', 'USDC'];
  
  for (const symbol of symbols) {
    await fetchPythPrice(symbol);
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('✅ Pyth price fetching test complete!');
  console.log('='.repeat(50));
}

main().catch(console.error);
