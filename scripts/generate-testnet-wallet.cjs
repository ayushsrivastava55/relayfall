const { generateSecretKey, generateWallet, getStxAddress } = require('@stacks/wallet-sdk');
const { TransactionVersion } = require('@stacks/transactions');

async function main() {
  console.log('========================================');
  console.log('  Generating New Testnet Wallet');
  console.log('========================================\n');

  // Generate a new mnemonic
  const mnemonic = generateSecretKey(256);

  // Create wallet from mnemonic
  const wallet = await generateWallet({
    secretKey: mnemonic,
    password: '',
  });

  // Get the first account
  const account = wallet.accounts[0];

  // Get testnet address
  const testnetAddress = getStxAddress({
    account,
    transactionVersion: TransactionVersion.Testnet,
  });

  console.log('Mnemonic (SAVE THIS - needed to recover wallet):');
  console.log(`  ${mnemonic}\n`);

  console.log('Private Key (use this for deployment):');
  console.log(`  ${account.stxPrivateKey}\n`);

  console.log('Testnet Address:');
  console.log(`  ${testnetAddress}\n`);

  console.log('========================================');
  console.log('  Next Steps');
  console.log('========================================');
  console.log('\n1. Get testnet STX from the faucet:');
  console.log(`   https://explorer.stacks.co/sandbox/faucet?chain=testnet`);
  console.log(`   Enter address: ${testnetAddress}\n`);

  console.log('2. Wait ~1 minute for STX to arrive\n');

  console.log('3. Deploy contracts:');
  console.log(`   TESTNET_PRIVATE_KEY=${account.stxPrivateKey} node scripts/deploy-testnet-contracts.cjs\n`);
}

main().catch(console.error);
