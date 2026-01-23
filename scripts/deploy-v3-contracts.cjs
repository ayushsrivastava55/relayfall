const { makeContractDeploy, broadcastTransaction, ClarityVersion, PostConditionMode } = require('@stacks/transactions');
const { createNetwork, STACKS_DEVNET } = require('@stacks/network');
const fs = require('fs');
const path = require('path');

const DEPLOYER_KEY = '753b7cc01a1a2e86221266a154af739463fce51219d97e4f856cd7200c3bd2a601';

const network = createNetwork({
  network: STACKS_DEVNET,
  client: { baseUrl: 'http://localhost:3999' },
});

async function deployContract(contractName, contractPath) {
  console.log(`\nDeploying ${contractName}...`);

  const codeBody = fs.readFileSync(path.join(__dirname, '..', contractPath), 'utf8');

  const tx = await makeContractDeploy({
    contractName,
    codeBody,
    senderKey: DEPLOYER_KEY,
    network,
    clarityVersion: ClarityVersion.Clarity2,
    fee: 200000n,
    postConditionMode: PostConditionMode.Allow,
  });

  const res = await broadcastTransaction({ transaction: tx, network });

  if (res.error) {
    console.log(`  ✗ Failed: ${res.error} - ${res.reason}`);
    return null;
  }

  console.log(`  Tx ID: ${res.txid}`);
  return res.txid;
}

async function waitForTx(txId, maxAttempts = 60) {
  console.log(`  Waiting for confirmation...`);
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`http://localhost:3999/extended/v1/tx/${txId}`);
      const data = await res.json();
      if (data.tx_status === 'success') {
        console.log(`  ✓ Confirmed!`);
        return true;
      } else if (data.tx_status === 'abort_by_response' || data.tx_status === 'abort_by_post_condition') {
        console.log(`  ✗ Aborted: ${JSON.stringify(data.tx_result)}`);
        return false;
      }
    } catch (e) {
      // Transaction not found yet
    }
    await new Promise(r => setTimeout(r, 2000));
  }
  console.log(`  ✗ Timeout waiting for confirmation`);
  return false;
}

async function main() {
  console.log('========================================');
  console.log('  Deploying V3 Contracts to Devnet');
  console.log('========================================');

  // Deploy USDCx token first (lending pool depends on it)
  const usdcxTxId = await deployContract('usdcx-token-v3', 'src/blockchain/contracts/usdcx-token-v3.clar');
  if (usdcxTxId) {
    await waitForTx(usdcxTxId);
  }

  // Deploy lending pool
  const lendingPoolTxId = await deployContract('lending-pool-v3', 'src/blockchain/contracts/lending-pool-v3.clar');
  if (lendingPoolTxId) {
    await waitForTx(lendingPoolTxId);
  }

  console.log('\n========================================');
  console.log('  Deployment Complete!');
  console.log('========================================');
  console.log('\nNew contract addresses:');
  console.log('  USDCx Token: ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.usdcx-token-v3');
  console.log('  Lending Pool: ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.lending-pool-v3');
}

main().catch(console.error);
