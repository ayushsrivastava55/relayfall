/**
 * Deploy RelayFall contracts to Stacks Testnet
 *
 * Prerequisites:
 * 1. Get testnet STX from: https://explorer.hiro.so/sandbox/faucet?chain=testnet
 * 2. Set TESTNET_PRIVATE_KEY in .env file
 *
 * Usage: npx ts-node scripts/deploy-testnet.ts
 */

import {
  makeContractDeploy,
  broadcastTransaction,
  AnchorMode,
  PostConditionMode,
  getAddressFromPrivateKey,
  TransactionVersion,
} from '@stacks/transactions';
import { StacksTestnet } from '@stacks/network';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load .env file
dotenv.config();

const TESTNET_API = 'https://api.testnet.hiro.so';

interface DeployResult {
  contractName: string;
  txId: string;
  status: 'pending' | 'success' | 'failed';
}

async function getAccountNonce(address: string): Promise<number> {
  const response = await fetch(`${TESTNET_API}/extended/v1/address/${address}/nonces`);
  const data = await response.json();
  return data.possible_next_nonce || 0;
}

async function deployContract(
  contractName: string,
  contractPath: string,
  mnemonic: string,
  nonce: number
): Promise<DeployResult> {
  console.log(`\n📦 Deploying ${contractName}...`);
  
  const contractSource = fs.readFileSync(
    path.resolve(__dirname, '..', contractPath),
    'utf8'
  );
  
  const network = new StacksTestnet({ url: TESTNET_API });
  
  const txOptions = {
    contractName,
    codeBody: contractSource,
    senderKey: mnemonic,
    network,
    anchorMode: AnchorMode.Any,
    postConditionMode: PostConditionMode.Allow,
    fee: 100000n, // 0.1 STX fee
    nonce: BigInt(nonce),
  };
  
  try {
    const transaction = await makeContractDeploy(txOptions);
    const broadcastResponse = await broadcastTransaction({ transaction, network });
    
    if ('error' in broadcastResponse) {
      console.error(`❌ Failed to deploy ${contractName}:`, broadcastResponse.error);
      return { contractName, txId: '', status: 'failed' };
    }
    
    console.log(`✅ ${contractName} broadcast successful!`);
    console.log(`   TX ID: ${broadcastResponse.txid}`);
    console.log(`   Explorer: https://explorer.hiro.so/txid/${broadcastResponse.txid}?chain=testnet`);
    
    return { contractName, txId: broadcastResponse.txid, status: 'pending' };
  } catch (error) {
    console.error(`❌ Error deploying ${contractName}:`, error);
    return { contractName, txId: '', status: 'failed' };
  }
}

async function main() {
  console.log('='.repeat(60));
  console.log('RelayFall - Testnet Contract Deployment');
  console.log('='.repeat(60));

  const privateKey = process.env.TESTNET_PRIVATE_KEY;
  if (!privateKey) {
    console.error('❌ TESTNET_PRIVATE_KEY not set in .env file');
    console.log('\nAdd to your .env file:');
    console.log('  TESTNET_PRIVATE_KEY=your_private_key_here');
    console.log('\nGet testnet STX from:');
    console.log('  https://explorer.hiro.so/sandbox/faucet?chain=testnet');
    process.exit(1);
  }

  // Get address from private key
  const address = getAddressFromPrivateKey(privateKey, TransactionVersion.Testnet);

  console.log(`\n📍 Deployer address: ${address}`);
  
  // Check balance
  const balanceResponse = await fetch(`${TESTNET_API}/extended/v1/address/${address}/stx`);
  const balanceData = await balanceResponse.json();
  const balanceSTX = Number(balanceData.balance) / 1_000_000;
  
  console.log(`💰 Balance: ${balanceSTX.toFixed(6)} STX`);
  
  if (balanceSTX < 1) {
    console.error('\n❌ Insufficient balance! Need at least 1 STX for deployment.');
    console.log('Get testnet STX from: https://explorer.hiro.so/sandbox/faucet?chain=testnet');
    process.exit(1);
  }
  
  // Get current nonce
  let nonce = await getAccountNonce(address);
  console.log(`🔢 Starting nonce: ${nonce}`);
  
  // Contracts to deploy
  // Note: lending-pool-v5 includes STX collateral functions
  const contracts = [
    // { name: 'usdcx-token-v3', path: 'src/blockchain/contracts/usdcx-token-v3.clar' },
    { name: 'lending-pool-v5', path: 'src/blockchain/contracts/lending-pool-v5.clar' },
  ];
  
  const results: DeployResult[] = [];
  
  for (const contract of contracts) {
    const result = await deployContract(
      contract.name,
      contract.path,
      account.stxPrivateKey,
      nonce
    );
    results.push(result);
    nonce++; // Increment nonce for next transaction
    
    // Wait a bit between deployments
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('Deployment Summary');
  console.log('='.repeat(60));
  
  for (const result of results) {
    const icon = result.status === 'failed' ? '❌' : '✅';
    console.log(`${icon} ${result.contractName}: ${result.status}`);
    if (result.txId) {
      console.log(`   https://explorer.hiro.so/txid/${result.txId}?chain=testnet`);
    }
  }
  
  // Output config update
  const successfulDeploys = results.filter(r => r.status !== 'failed');
  if (successfulDeploys.length > 0) {
    console.log('\n📝 Update your config with:');
    console.log('```typescript');
    console.log(`// src/config/index.ts - TESTNET_CONTRACTS`);
    console.log(`lendingPool: {`);
    console.log(`  address: '${address}',`);
    console.log(`  contractName: 'lending-pool-v4',`);
    console.log(`  chain: 'stacks' as const,`);
    console.log(`},`);
    console.log('```');
  }
  
  console.log('\n✨ Deployment script complete!');
  console.log('Monitor transactions at: https://explorer.hiro.so/?chain=testnet');
}

main().catch(console.error);
