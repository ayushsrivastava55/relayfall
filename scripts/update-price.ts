#!/usr/bin/env tsx
/**
 * Update Price Script for RelayFall Lending Pool
 * Updates the price cache for collateral assets on testnet
 */

import { StacksTestnet, StacksMainnet } from '@stacks/network';
import { (
  standardPrincipalCV,
  contractPrincipalCV,
  stringAsciiCV,
  uintCV,
  createClarityVersion,
) from '@stacks/transactions';
import {
  makeContractCall,
  broadcastTransaction,
  TxBroadcastResult,
} from '@stacks/transactions';
import { readFileSync } from 'fs';

// Configuration
const NETWORK = 'testnet'; // Change to 'mainnet' for production
const CONTRACT_ADDRESS = 'ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5';
const CONTRACT_NAME = 'lending-pool-v6';

// Prices in micro-units (6 decimals)
const PRICES = {
  BTC: 97500 * 1_000_000,   // $97,500
  ETH: 3200 * 1_000_000,    // $3,200
  SOL: 185 * 1_000_000,     // $185
  STX: 185 * 1_000_000,     // $1.85 (6 decimals for micro-units)
};

// Pad symbol to 8 characters (Clarity string-ascii(8))
function padSymbol(symbol: string): string {
  return symbol.padEnd(8, ' ');
}

async function updatePrice(symbol: string, price: number) {
  console.log(`\n📊 Updating price for ${symbol}...`);
  console.log(`   Price: $${(price / 1_000_000).toFixed(2)}`);

  const network = NETWORK === 'mainnet' ? new StacksMainnet() : new StacksTestnet();

  const txOptions = {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: 'update-price',
    functionArgs: [
      stringAsciiCV(padSymbol(symbol)),
      uintCV(price),
    ],
    senderKey: process.env.STX_PRIVATE_KEY!, // Your private key
    network,
    fee: 2000, // 0.002 STX fee
  };

  try {
    const transaction = await makeContractCall(txOptions);
    const broadcastResult = await broadcastTransaction(transaction, network);
    console.log(`✅ Transaction broadcast!`);
    console.log(`   TX ID: ${broadcastResult.txid}`);
    console.log(`   Explorer: https://explorer.hiro.so/txid/${broadcastResult.txid}?chain=${NETWORK}`);
    return broadcastResult;
  } catch (error) {
    console.error(`❌ Error updating ${symbol} price:`, error);
    throw error;
  }
}

async function updateAllPrices() {
  console.log('🚀 Starting price updates for RelayFall Lending Pool');
  console.log(`   Network: ${NETWORK}`);
  console.log(`   Contract: ${CONTRACT_ADDRESS}.${CONTRACT_NAME}`);

  if (!process.env.STX_PRIVATE_KEY) {
    console.error('❌ Error: STX_PRIVATE_KEY environment variable not set!');
    console.log('\n📝 Usage:');
    console.log('   export STX_PRIVATE_KEY=your_private_key_here');
    console.log('   tsx scripts/update-price.ts');
    process.exit(1);
  }

  try {
    // Update each price
    await updatePrice('BTC', PRICES.BTC);
    await updatePrice('ETH', PRICES.ETH);
    await updatePrice('SOL', PRICES.SOL);
    await updatePrice('STX', PRICES.STX);

    console.log('\n✅ All prices updated successfully!');
    console.log('⏳ Wait ~30 seconds for transactions to confirm, then refresh your app');
  } catch (error) {
    console.error('\n❌ Failed to update prices:', error);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === new URL(import.meta.url).href) {
  updateAllPrices();
}

export { updatePrice, updateAllPrices };
