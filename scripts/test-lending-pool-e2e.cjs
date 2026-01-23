const {
  makeContractCall,
  fetchCallReadOnlyFunction,
  uintCV,
  stringAsciiCV,
  contractPrincipalCV,
  standardPrincipalCV,
  broadcastTransaction,
  cvToJSON,
  noneCV,
  PostConditionMode,
  Pc,
  FungibleConditionCode,
} = require('@stacks/transactions');
const { createNetwork, STACKS_DEVNET } = require('@stacks/network');

// Contract addresses
const DEPLOYER = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
const LENDING_POOL = 'lending-pool-v3';
const USDCX_TOKEN = 'usdcx-token-v3';

// Test wallet (wallet_1 from Devnet.toml)
const WALLET_1_ADDRESS = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';
const WALLET_1_KEY = '7287ba251d44a4d3fd9276c88ce34c5c52a038955511cccaf77e61068649c17801';

// Amounts (6 decimals for USDCx)
const SUPPLY_AMOUNT = 50000000n;  // 50 USDCx
const BORROW_AMOUNT = 10000000n;  // 10 USDCx
const COLLATERAL_AMOUNT = 100000n; // 0.1 STX worth of collateral (in micro units for price calc)
const REPAY_AMOUNT = 10000000n;   // 10 USDCx
const WITHDRAW_AMOUNT = 50000000n; // 50 USDCx

const network = createNetwork({
  network: STACKS_DEVNET,
  client: { baseUrl: 'http://localhost:3999' },
});

// Helper to wait for transaction confirmation
async function waitForTx(txId, maxAttempts = 30) {
  console.log(`  Waiting for tx: ${txId}`);
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`http://localhost:3999/extended/v1/tx/${txId}`);
      const data = await res.json();
      if (data.tx_status === 'success') {
        console.log(`  ✓ Transaction confirmed!`);
        return data;
      } else if (data.tx_status === 'abort_by_response') {
        console.log(`  ✗ Transaction aborted: ${JSON.stringify(data.tx_result)}`);
        return data;
      } else if (data.tx_status === 'abort_by_post_condition') {
        console.log(`  ✗ Transaction aborted by post condition`);
        return data;
      }
    } catch (e) {
      // Transaction not found yet
    }
    await new Promise(r => setTimeout(r, 2000));
  }
  throw new Error('Transaction timeout');
}

// Read-only call helper
async function readOnly(functionName, args = [], sender = WALLET_1_ADDRESS) {
  const result = await fetchCallReadOnlyFunction({
    contractAddress: DEPLOYER,
    contractName: LENDING_POOL,
    functionName,
    functionArgs: args,
    senderAddress: sender,
    network,
  });
  return cvToJSON(result);
}

// Contract call helper
async function contractCall(functionName, args, senderKey = WALLET_1_KEY, postConditions = []) {
  const tx = await makeContractCall({
    contractAddress: DEPLOYER,
    contractName: LENDING_POOL,
    functionName,
    functionArgs: args,
    senderKey,
    network,
    fee: 10000n,
    postConditionMode: PostConditionMode.Allow, // Allow all asset transfers
    postConditions,
  });
  const res = await broadcastTransaction({ transaction: tx, network });
  if (res.error) {
    throw new Error(`Broadcast failed: ${res.error} - ${res.reason}`);
  }
  return res.txid;
}

async function getUSDCxBalance(address) {
  const result = await fetchCallReadOnlyFunction({
    contractAddress: DEPLOYER,
    contractName: USDCX_TOKEN,
    functionName: 'get-balance',
    functionArgs: [standardPrincipalCV(address)],
    senderAddress: address,
    network,
  });
  return cvToJSON(result);
}

async function main() {
  console.log('\n========================================');
  console.log('  RelayFall Lending Pool E2E Test');
  console.log('========================================\n');

  console.log(`Deployer: ${DEPLOYER}`);
  console.log(`Test Wallet: ${WALLET_1_ADDRESS}`);
  console.log(`Lending Pool: ${DEPLOYER}.${LENDING_POOL}`);
  console.log(`USDCx Token: ${DEPLOYER}.${USDCX_TOKEN}\n`);

  // ==========================================
  // TEST 1: Get Pool Stats
  // ==========================================
  console.log('─────────────────────────────────────');
  console.log('TEST 1: Get Pool Stats');
  console.log('─────────────────────────────────────');

  const poolStats = await readOnly('get-pool-stats');
  console.log('Pool Stats:', JSON.stringify(poolStats, null, 2));

  // ==========================================
  // TEST 2: Check USDCx Balance
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 2: Check USDCx Balance');
  console.log('─────────────────────────────────────');

  const balance = await getUSDCxBalance(WALLET_1_ADDRESS);
  console.log('USDCx Balance:', JSON.stringify(balance, null, 2));

  const balanceValue = balance.value?.value || balance.value;
  if (!balanceValue || BigInt(balanceValue) < SUPPLY_AMOUNT) {
    console.log('\n⚠ Insufficient USDCx balance. Please mint tokens first:');
    console.log(`  node scripts/mint-devnet-usdcx.cjs ${WALLET_1_ADDRESS} 100000000`);
    process.exit(1);
  }

  // ==========================================
  // TEST 3: Supply USDCx
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 3: Supply USDCx');
  console.log('─────────────────────────────────────');
  console.log(`  Supplying ${Number(SUPPLY_AMOUNT) / 1e6} USDCx...`);

  try {
    const supplyTxId = await contractCall('supply-usdcx', [
      uintCV(SUPPLY_AMOUNT),
      contractPrincipalCV(DEPLOYER, USDCX_TOKEN),
    ]);
    await waitForTx(supplyTxId);
  } catch (e) {
    console.log('  Supply error:', e.message);
  }

  // ==========================================
  // TEST 4: Check User Position
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 4: Check User Position');
  console.log('─────────────────────────────────────');

  const position = await readOnly('get-user-position', [
    standardPrincipalCV(WALLET_1_ADDRESS)
  ]);
  console.log('User Position:', JSON.stringify(position, null, 2));

  // ==========================================
  // TEST 5: Check Pool Stats After Supply
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 5: Pool Stats After Supply');
  console.log('─────────────────────────────────────');

  const poolStatsAfterSupply = await readOnly('get-pool-stats');
  console.log('Pool Stats:', JSON.stringify(poolStatsAfterSupply, null, 2));

  // ==========================================
  // TEST 6: Check Max Borrow
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 6: Check Max Borrow for STX Collateral');
  console.log('─────────────────────────────────────');

  // Using STX as collateral symbol (padded to 8 chars)
  const maxBorrow = await readOnly('get-max-borrow', [
    uintCV(1000000n),  // 1 STX worth
    stringAsciiCV('STX     '),
  ]);
  console.log('Max Borrow (1 STX collateral):', JSON.stringify(maxBorrow, null, 2));

  // ==========================================
  // TEST 7: Check Asset Price
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 7: Check Asset Prices');
  console.log('─────────────────────────────────────');

  for (const symbol of ['BTC     ', 'ETH     ', 'SOL     ', 'STX     ']) {
    const price = await readOnly('get-asset-price', [stringAsciiCV(symbol)]);
    console.log(`  ${symbol.trim()}: $${Number(price.value?.value || price.value) / 1e6}`);
  }

  // ==========================================
  // TEST 8: Borrow USDCx
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 8: Borrow USDCx with STX Collateral');
  console.log('─────────────────────────────────────');

  // Calculate how much collateral needed for 10 USDCx
  // STX price = $1.85, LTV = 65%
  // To borrow 10 USDCx, need collateral worth ~$15.38 = ~8.3 STX = 8300000 micro-units
  const stxCollateral = 10000000n; // 10 STX worth
  console.log(`  Borrowing ${Number(BORROW_AMOUNT) / 1e6} USDCx with ${Number(stxCollateral) / 1e6} STX collateral...`);

  try {
    const borrowTxId = await contractCall('borrow-usdcx', [
      uintCV(stxCollateral),
      stringAsciiCV('STX     '),
      uintCV(BORROW_AMOUNT),
      contractPrincipalCV(DEPLOYER, USDCX_TOKEN),
    ]);
    await waitForTx(borrowTxId);
  } catch (e) {
    console.log('  Borrow error:', e.message);
  }

  // ==========================================
  // TEST 9: Check Position After Borrow
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 9: Position After Borrow');
  console.log('─────────────────────────────────────');

  const positionAfterBorrow = await readOnly('get-user-position-with-id', [
    standardPrincipalCV(WALLET_1_ADDRESS)
  ]);
  console.log('User Position:', JSON.stringify(positionAfterBorrow, null, 2));

  // ==========================================
  // TEST 10: Repay USDCx
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 10: Repay USDCx');
  console.log('─────────────────────────────────────');
  console.log(`  Repaying ${Number(REPAY_AMOUNT) / 1e6} USDCx...`);

  try {
    const repayTxId = await contractCall('repay-usdcx', [
      uintCV(REPAY_AMOUNT),
      contractPrincipalCV(DEPLOYER, USDCX_TOKEN),
    ]);
    await waitForTx(repayTxId);
  } catch (e) {
    console.log('  Repay error:', e.message);
  }

  // ==========================================
  // TEST 11: Check Position After Repay
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 11: Position After Repay');
  console.log('─────────────────────────────────────');

  const positionAfterRepay = await readOnly('get-user-position', [
    standardPrincipalCV(WALLET_1_ADDRESS)
  ]);
  console.log('User Position:', JSON.stringify(positionAfterRepay, null, 2));

  // ==========================================
  // TEST 12: Withdraw Supply
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 12: Withdraw Supply');
  console.log('─────────────────────────────────────');
  console.log(`  Withdrawing ${Number(WITHDRAW_AMOUNT) / 1e6} USDCx...`);

  try {
    const withdrawTxId = await contractCall('withdraw-supply', [
      uintCV(WITHDRAW_AMOUNT),
      contractPrincipalCV(DEPLOYER, USDCX_TOKEN),
    ]);
    await waitForTx(withdrawTxId);
  } catch (e) {
    console.log('  Withdraw error:', e.message);
  }

  // ==========================================
  // TEST 13: Final State
  // ==========================================
  console.log('\n─────────────────────────────────────');
  console.log('TEST 13: Final State');
  console.log('─────────────────────────────────────');

  const finalPoolStats = await readOnly('get-pool-stats');
  console.log('Final Pool Stats:', JSON.stringify(finalPoolStats, null, 2));

  const finalPosition = await readOnly('get-user-position', [
    standardPrincipalCV(WALLET_1_ADDRESS)
  ]);
  console.log('Final User Position:', JSON.stringify(finalPosition, null, 2));

  const finalBalance = await getUSDCxBalance(WALLET_1_ADDRESS);
  console.log('Final USDCx Balance:', JSON.stringify(finalBalance, null, 2));

  console.log('\n========================================');
  console.log('  E2E Test Complete!');
  console.log('========================================\n');
}

main().catch((error) => {
  console.error('E2E Test failed:', error);
  process.exit(1);
});
