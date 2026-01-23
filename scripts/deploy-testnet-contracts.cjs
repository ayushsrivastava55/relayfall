const { makeContractDeploy, broadcastTransaction, ClarityVersion, PostConditionMode, getNonce } = require('@stacks/transactions');
const { createNetwork, STACKS_TESTNET } = require('@stacks/network');
const fs = require('fs');
const path = require('path');

// Load .env file manually (no dotenv dependency)
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match && !process.env[match[1].trim()]) {
      process.env[match[1].trim()] = match[2].trim();
    }
  });
}

// Get private key from .env or environment variable
const DEPLOYER_KEY = process.env.TESTNET_PRIVATE_KEY;

if (!DEPLOYER_KEY) {
  console.error('Error: TESTNET_PRIVATE_KEY environment variable not set');
  console.log('\nTo deploy to testnet:');
  console.log('1. Get a testnet account from Leather/Hiro wallet');
  console.log('2. Get testnet STX from: https://explorer.stacks.co/sandbox/faucet?chain=testnet');
  console.log('3. Export your private key and run:');
  console.log('   TESTNET_PRIVATE_KEY=your_private_key node scripts/deploy-testnet-contracts.cjs');
  process.exit(1);
}

const network = createNetwork({
  network: STACKS_TESTNET,
  client: { baseUrl: 'https://api.testnet.hiro.so' },
});

async function getAccountNonce(address) {
  const response = await fetch(`https://api.testnet.hiro.so/extended/v1/address/${address}/nonces`);
  const data = await response.json();
  return data.possible_next_nonce;
}

async function deployContract(contractName, contractPath, nonce) {
  console.log(`\nDeploying ${contractName}...`);

  const codeBody = fs.readFileSync(path.join(__dirname, '..', contractPath), 'utf8');

  const tx = await makeContractDeploy({
    contractName,
    codeBody,
    senderKey: DEPLOYER_KEY,
    network,
    clarityVersion: ClarityVersion.Clarity2,
    fee: 100000n, // 0.1 STX fee for testnet
    nonce,
    postConditionMode: PostConditionMode.Allow,
  });

  const res = await broadcastTransaction({ transaction: tx, network });

  if (res.error) {
    console.log(`  ✗ Failed: ${res.error} - ${res.reason}`);
    if (res.reason_data) {
      console.log(`  Details:`, JSON.stringify(res.reason_data, null, 2));
    }
    return null;
  }

  console.log(`  Tx ID: ${res.txid}`);
  console.log(`  Explorer: https://explorer.stacks.co/txid/${res.txid}?chain=testnet`);
  return res.txid;
}

async function waitForTx(txId, maxAttempts = 120) {
  console.log(`  Waiting for confirmation (this may take a few minutes on testnet)...`);
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`https://api.testnet.hiro.so/extended/v1/tx/${txId}`);
      const data = await res.json();
      if (data.tx_status === 'success') {
        console.log(`  ✓ Confirmed!`);
        return true;
      } else if (data.tx_status === 'abort_by_response' || data.tx_status === 'abort_by_post_condition') {
        console.log(`  ✗ Aborted: ${JSON.stringify(data.tx_result)}`);
        return false;
      }
      process.stdout.write('.');
    } catch (e) {
      // Transaction not found yet
    }
    await new Promise(r => setTimeout(r, 5000)); // Check every 5 seconds
  }
  console.log(`\n  ⚠ Timeout - check explorer for status`);
  return false;
}

async function main() {
  console.log('========================================');
  console.log('  Deploying Contracts to Stacks Testnet');
  console.log('========================================');

  // Get deployer address from private key
  const { getAddressFromPrivateKey } = require('@stacks/transactions');
  const deployerAddress = getAddressFromPrivateKey(DEPLOYER_KEY, 'testnet');
  console.log(`\nDeployer address: ${deployerAddress}`);

  // Check balance
  const balanceRes = await fetch(`https://api.testnet.hiro.so/extended/v1/address/${deployerAddress}/balances`);
  const balanceData = await balanceRes.json();
  const stxBalance = parseInt(balanceData.stx?.balance || '0') / 1_000_000;
  console.log(`STX Balance: ${stxBalance} STX`);

  if (stxBalance < 1) {
    console.log('\n⚠ Low balance! Get testnet STX from:');
    console.log('https://explorer.stacks.co/sandbox/faucet?chain=testnet');
    process.exit(1);
  }

  // Get current nonce
  let nonce = await getAccountNonce(deployerAddress);
  console.log(`Starting nonce: ${nonce}`);

  // Deploy USDCx token first
  const usdcxTxId = await deployContract('usdcx-token-v3', 'src/blockchain/contracts/usdcx-token-v3.clar', nonce);
  if (usdcxTxId) {
    await waitForTx(usdcxTxId);
    nonce++;
  }

  // Deploy lending pool
  const lendingPoolTxId = await deployContract('lending-pool-v3', 'src/blockchain/contracts/lending-pool-v3.clar', nonce);
  if (lendingPoolTxId) {
    await waitForTx(lendingPoolTxId);
  }

  console.log('\n========================================');
  console.log('  Deployment Complete!');
  console.log('========================================');
  console.log(`\nContract addresses (update src/config/index.ts):`);
  console.log(`  TESTNET_CONTRACTS.lendingPool.address = '${deployerAddress}'`);
  console.log(`  TESTNET_CONTRACTS.lendingPool.contractName = 'lending-pool-v3'`);
  console.log(`  TESTNET_CONTRACTS.usdcxToken.address = '${deployerAddress}'`);
  console.log(`  TESTNET_CONTRACTS.usdcxToken.contractName = 'usdcx-token-v3'`);
}

main().catch(console.error);
