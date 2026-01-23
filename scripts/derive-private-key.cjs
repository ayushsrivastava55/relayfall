const { generateWallet, getStxAddress } = require('@stacks/wallet-sdk');

const mnemonic = process.argv.slice(2).join(' ');

if (!mnemonic || mnemonic.split(' ').length !== 24) {
  console.log('Usage: node scripts/derive-private-key.cjs <24 word seed phrase>');
  console.log('Example: node scripts/derive-private-key.cjs word1 word2 word3 ... word24');
  process.exit(1);
}

async function main() {
  console.log('\nDeriving keys from seed phrase...\n');

  const wallet = await generateWallet({
    secretKey: mnemonic,
    password: '',
  });

  const account = wallet.accounts[0];

  // Testnet address
  const testnetAddress = getStxAddress({
    account,
    transactionVersion: 0x80, // Testnet
  });

  // Mainnet address (for reference)
  const mainnetAddress = getStxAddress({
    account,
    transactionVersion: 0x00, // Mainnet
  });

  console.log('Testnet Address:', testnetAddress);
  console.log('Mainnet Address:', mainnetAddress);
  console.log('\nPrivate Key (hex):');
  console.log(account.stxPrivateKey);
  console.log('\n--- Deploy Command ---');
  console.log(`TESTNET_PRIVATE_KEY=${account.stxPrivateKey} node scripts/deploy-testnet-contracts.cjs`);
}

main().catch(console.error);
