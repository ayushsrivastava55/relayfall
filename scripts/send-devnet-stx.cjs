const { makeSTXTokenTransfer, broadcastTransaction } = require('@stacks/transactions');
const { createNetwork, STACKS_DEVNET } = require('@stacks/network');

const RECIPIENT = process.argv[2];
const AMOUNT = process.argv[3] ? BigInt(process.argv[3]) : 10_000_000n; // default: 10 STX (6 decimals)

if (!RECIPIENT) {
  console.error('Usage: node scripts/send-devnet-stx.cjs <ST_ADDRESS> [AMOUNT_USTX]');
  process.exit(1);
}

const DEPLOYER_KEY =
  '753b7cc01a1a2e86221266a154af739463fce51219d97e4f856cd7200c3bd2a601';

(async () => {
  const network = createNetwork({
    network: STACKS_DEVNET,
    client: { baseUrl: 'http://localhost:3999' },
  });

  const tx = await makeSTXTokenTransfer({
    recipient: RECIPIENT,
    amount: AMOUNT,
    senderKey: DEPLOYER_KEY,
    network,
  });

  const res = await broadcastTransaction({ transaction: tx, network });
  console.log(res);
})().catch((error) => {
  console.error('STX transfer failed:', error);
  process.exit(1);
});
