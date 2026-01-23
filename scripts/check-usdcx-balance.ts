/**
 * Check USDCx balance on Stacks testnet
 */

import { cvToJSON, hexToCV } from '@stacks/transactions';

const TESTNET_USDCX = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.usdcx';
const STACKS_API = 'https://api.testnet.hiro.so';

async function checkUSDCxBalance(stacksAddress: string) {
  console.log(`\n🔍 Checking USDCx balance for: ${stacksAddress}\n`);

  try {
    // Call get-balance read-only function
    const response = await fetch(
      `${STACKS_API}/v2/contracts/call-read/${TESTNET_USDCX}/get-balance`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: stacksAddress,
          arguments: [`0x0516${stacksAddress.slice(2)}`], // principal CV
        }),
      }
    );

    const data = await response.json();

    if (data.okay) {
      const result = hexToCV(data.result);
      const balance = cvToJSON(result);
      const balanceInUSDC = Number(balance.value) / 1_000_000; // 6 decimals

      console.log('✅ Balance found!');
      console.log(`   USDCx Balance: ${balanceInUSDC} USDCx`);
      console.log(`   Raw Balance: ${balance.value}`);
    } else {
      console.log('❌ Error reading balance:', data.cause);
    }

    // Also check account info
    console.log('\n📊 Checking account info...');
    const accountResponse = await fetch(
      `${STACKS_API}/extended/v1/address/${stacksAddress}/balances`
    );
    const accountData = await accountResponse.json();

    console.log('\n💰 Fungible Tokens:');
    if (accountData.fungible_tokens) {
      Object.entries(accountData.fungible_tokens).forEach(([token, data]: [string, any]) => {
        console.log(`   ${token}: ${Number(data.balance) / 1_000_000}`);
      });
    } else {
      console.log('   No fungible tokens found');
    }

    console.log('\n🔗 View on Explorer:');
    console.log(`   https://explorer.hiro.so/address/${stacksAddress}?chain=testnet`);

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Get address from command line or use default
const address = process.argv[2] || 'ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5';
checkUSDCxBalance(address);
