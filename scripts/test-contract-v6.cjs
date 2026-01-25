/**
 * Test lending-pool-v5 contract on Stacks Testnet
 *
 * Run: node scripts/test-contract-v5.cjs
 */

const {
  fetchCallReadOnlyFunction,
  standardPrincipalCV,
  uintCV,
  stringAsciiCV,
  getAddressFromPrivateKey,
  makeContractCall,
  broadcastTransaction,
  AnchorMode,
  PostConditionMode,
} = require('@stacks/transactions');
const { STACKS_TESTNET } = require('@stacks/network');
require('dotenv').config();

const TESTNET_API = 'https://api.testnet.hiro.so';
const network = STACKS_TESTNET;

// TESTNET_VERSION = 0x80
const TESTNET_VERSION = 0x80;

// Contract details
const CONTRACT_ADDRESS = 'ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5';
const CONTRACT_NAME = 'lending-pool-v6';

// Pad symbol to 8 characters
function padSymbol(symbol) {
  return symbol.padEnd(8, ' ');
}

// Helper to stringify results
function stringify(obj) {
  return JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2);
}

// ============ Read-Only Tests ============

async function testGetPoolStats() {
  console.log('\n📊 Testing get-pool-stats...');
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-pool-stats',
      functionArgs: [],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    console.log('   ✅ Pool Stats:', stringify(result));
    return true;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    return false;
  }
}

async function testGetAssetPrice(symbol) {
  console.log(`\n💵 Testing get-asset-price for ${symbol}...`);
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-asset-price',
      functionArgs: [stringAsciiCV(padSymbol(symbol))],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    console.log('   ✅ Price result:', stringify(result));
    return true;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    return false;
  }
}

async function testGetAssetLtv(symbol) {
  console.log(`\n📈 Testing get-asset-ltv for ${symbol}...`);
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-asset-ltv',
      functionArgs: [stringAsciiCV(padSymbol(symbol))],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    console.log('   ✅ LTV result:', stringify(result));
    return true;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    return false;
  }
}

async function testGetStxCollateral(userAddress) {
  console.log(`\n🔒 Testing get-stx-collateral for ${userAddress.slice(0, 10)}...`);
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-stx-collateral',
      functionArgs: [standardPrincipalCV(userAddress)],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    console.log('   ✅ STX Collateral:', stringify(result));
    return true;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    return false;
  }
}

async function testGetUserPosition(userAddress) {
  console.log(`\n👤 Testing get-user-position for ${userAddress.slice(0, 10)}...`);
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-user-position',
      functionArgs: [standardPrincipalCV(userAddress)],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    console.log('   ✅ User Position:', stringify(result));
    return true;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    return false;
  }
}

async function testGetMaxBorrow() {
  console.log('\n💳 Testing get-max-borrow...');
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-max-borrow',
      functionArgs: [
        uintCV(100000000n), // 100 STX in micro-units
        stringAsciiCV(padSymbol('STX')),
      ],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    console.log('   ✅ Max Borrow (100 STX collateral):', stringify(result));
    return true;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    return false;
  }
}

async function testIsPaused() {
  console.log('\n⏸️ Testing is-paused...');
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'is-paused',
      functionArgs: [],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    console.log('   ✅ Is Paused:', stringify(result));
    return true;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    return false;
  }
}

async function testGetOwner() {
  console.log('\n👑 Testing get-owner...');
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-owner',
      functionArgs: [],
      network,
      senderAddress: CONTRACT_ADDRESS,
    });
    console.log('   ✅ Owner:', stringify(result));
    return true;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    return false;
  }
}

// ============ Write Function Test (Update Prices) ============

async function testUpdateAllPrices(privateKey) {
  console.log('\n📝 Testing update-prices (batch)...');

  const address = 'ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5';
  console.log(`   Sender: ${address}`);

  try {
    // Get nonce
    const nonceResponse = await fetch(`${TESTNET_API}/extended/v1/address/${address}/nonces`);
    const nonceData = await nonceResponse.json();
    const nonce = nonceData.possible_next_nonce || 0;

    // Prices in micro-units (6 decimals)
    const btcPrice = 95000000000n;  // $95,000
    const ethPrice = 3300000000n;   // $3,300
    const solPrice = 180000000n;    // $180
    const stxPrice = 500000n;       // $0.50

    const txOptions = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'update-prices',
      functionArgs: [
        uintCV(btcPrice),
        uintCV(ethPrice),
        uintCV(solPrice),
        uintCV(stxPrice),
      ],
      senderKey: privateKey,
      network,
      anchorMode: AnchorMode.Any,
      postConditionMode: PostConditionMode.Allow,
      fee: 50000n,
      nonce: BigInt(nonce),
    };

    const transaction = await makeContractCall(txOptions);
    const broadcastResponse = await broadcastTransaction({ transaction, network });

    if (broadcastResponse.error) {
      console.log('   ❌ Broadcast error:', broadcastResponse.error, broadcastResponse.reason);
      return false;
    }

    console.log('   ✅ TX broadcast:', broadcastResponse.txid);
    console.log(`   🔗 https://explorer.hiro.so/txid/${broadcastResponse.txid}?chain=testnet`);
    console.log('   📊 Prices set: BTC=$95k, ETH=$3.3k, SOL=$180, STX=$0.50');
    return true;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    return false;
  }
}

// ============ Main ============

async function main() {
  console.log('='.repeat(60));
  console.log('RelayFall lending-pool-v5 Contract Test');
  console.log('='.repeat(60));
  console.log(`Contract: ${CONTRACT_ADDRESS}.${CONTRACT_NAME}`);
  console.log(`Network: Stacks Testnet`);
  console.log(`Timestamp: ${new Date().toISOString()}`);

  const privateKey = process.env.TESTNET_PRIVATE_KEY;
  // The deployer address (owner of the contract)
  const senderAddress = 'ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5';
  console.log(`Tester Address: ${senderAddress}`);

  // ============ Read-Only Tests ============
  console.log('\n' + '='.repeat(60));
  console.log('READ-ONLY FUNCTION TESTS');
  console.log('='.repeat(60));

  await testGetOwner();
  await testIsPaused();
  await testGetPoolStats();
  await testGetAssetPrice('STX');
  await testGetAssetPrice('BTC');
  await testGetAssetLtv('STX');
  await testGetMaxBorrow();
  await testGetStxCollateral(senderAddress);
  await testGetUserPosition(senderAddress);

  // ============ Write Tests (if private key available) ============
  if (privateKey) {
    console.log('\n' + '='.repeat(60));
    console.log('WRITE FUNCTION TESTS (requires owner)');
    console.log('='.repeat(60));

    await testUpdateAllPrices(privateKey);
  } else {
    console.log('\n⚠️  Skipping write tests (no TESTNET_PRIVATE_KEY in .env)');
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ Contract test complete!');
  console.log('='.repeat(60));
}

main().catch(console.error);
