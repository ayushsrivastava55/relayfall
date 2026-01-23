const { makeContractCall, uintCV, standardPrincipalCV, broadcastTransaction } = require('@stacks/transactions');
const { createNetwork, STACKS_DEVNET } = require('@stacks/network');

const RECIPIENT = process.argv[2];
const AMOUNT = process.argv[3] ? BigInt(process.argv[3]) : 100000000n; // default: 100 USDCx (6 decimals)

if (!RECIPIENT) {
  console.error('Usage: node scripts/mint-devnet-usdcx.cjs <ST_ADDRESS> [AMOUNT_UUSDCX]');
  process.exit(1);
}

const DEPLOYER_KEY =
  '753b7cc01a1a2e86221266a154af739463fce51219d97e4f856cd7200c3bd2a601';

(async () => {
  const network = createNetwork({
    network: STACKS_DEVNET,
    client: { baseUrl: 'http://localhost:3999' },
  });

  const tx = await makeContractCall({
    contractAddress: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
    contractName: 'usdcx-token-v3',
    functionName: 'mint',
    functionArgs: [uintCV(AMOUNT), standardPrincipalCV(RECIPIENT)],
    senderKey: DEPLOYER_KEY,
    network,
  });

  const res = await broadcastTransaction({ transaction: tx, network });
  console.log(res);
})().catch((error) => {
  console.error('Mint failed:', error);
  process.exit(1);
});
