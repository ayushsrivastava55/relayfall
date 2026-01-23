const { makeContractCall, uintCV, standardPrincipalCV, broadcastTransaction } = require('@stacks/transactions');
const { createNetwork, STACKS_TESTNET } = require('@stacks/network');
const fs = require('fs');
const path = require('path');

// Load .env file
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match && !process.env[match[1].trim()]) {
      process.env[match[1].trim()] = match[2].trim();
    }
  });
}

const DEPLOYER_KEY = process.env.TESTNET_PRIVATE_KEY;
const RECIPIENT = process.argv[2];
const AMOUNT = process.argv[3] ? BigInt(process.argv[3]) : 500000000n; // default: 500 USDCx

if (!DEPLOYER_KEY) {
  console.error('Error: TESTNET_PRIVATE_KEY not set in .env');
  process.exit(1);
}

if (!RECIPIENT) {
  console.error('Usage: node scripts/mint-testnet-usdcx.cjs <ST_ADDRESS> [AMOUNT_UUSDCX]');
  process.exit(1);
}

const network = createNetwork({
  network: STACKS_TESTNET,
  client: { baseUrl: 'https://api.testnet.hiro.so' },
});

(async () => {
  console.log(`Minting ${Number(AMOUNT) / 1_000_000} USDCx to ${RECIPIENT}...`);

  const tx = await makeContractCall({
    contractAddress: 'ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5',
    contractName: 'usdcx-token-v3',
    functionName: 'mint',
    functionArgs: [uintCV(AMOUNT), standardPrincipalCV(RECIPIENT)],
    senderKey: DEPLOYER_KEY,
    network,
    fee: 50000n,
  });

  const res = await broadcastTransaction({ transaction: tx, network });

  if (res.error) {
    console.error('Error:', res.error, res.reason);
    process.exit(1);
  }

  console.log('Tx ID:', res.txid);
  console.log('Explorer: https://explorer.stacks.co/txid/' + res.txid + '?chain=testnet');
})().catch(console.error);
