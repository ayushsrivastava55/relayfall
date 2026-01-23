# 💰 How to Get USDCx on Stacks Testnet

Complete guide to getting USDCx on Stacks testnet for testing the lending pool.

## 🌐 What is USDCx?

**USDCx** is Circle's USDC-branded token on Stacks, minted through Circle's **xReserve protocol**.

**Key Points:**
- ✅ 1:1 backed by USDC on Ethereum
- ✅ Already deployed on testnet!
- ✅ Can be bridged from Ethereum Sepolia
- ✅ Free to test with

## 📋 Option 1: Bridge USDC from Ethereum Sepolia (Recommended)

### Prerequisites

1. **Ethereum Sepolia Wallet** (MetaMask or similar)
   - Get Sepolia ETH from: https://sepoliafaucet.com/

2. **USDC on Sepolia**
   - Contract: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`
   - Faucet: https://faucet.circle.com/ (or get from Uniswap)

3. **Stacks Testnet Wallet** (Hiro or Leather)
   - Address starts with `ST1...`

### Step-by-Step Guide

#### 1. Get USDC on Sepolia

**Option A: From Faucet**
- Go to: https://faucet.circle.com/
- Select USDC on Sepolia
- Enter your Ethereum address
- Receive 10 USDC (free!)

**Option B: Bridge from Ethereum**
- Bridge ETH from mainnet to Sepolia
- Swap for USDC on Uniswap
- Or use testnet faucets

#### 2. Get Testnet STX

- Go to: https://faucet.stacks.co/
- Enter your Stacks address (starts with `ST1...`)
- Receive 10,000 testnet STX

#### 3. Bridge USDC → USDCx

**Using the JavaScript Guide:**

```bash
cd /path/to/relayfall

# Create a bridge script
mkdir -p scripts
```

**Create `scripts/bridge-usdcx.js`:**

```javascript
import "dotenv/config";
import {
  createWalletClient,
  createPublicClient,
  http,
  parseUnits,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { bytes32FromBytes, remoteRecipientCoder } from "./src/blockchain/stacks/helpers";

// Configuration
const config = {
  ETH_RPC_URL: process.env.VITE_ETHEREUM_RPC || "https://ethereum-sepolia.publicnode.com",
  PRIVATE_KEY: process.env.PRIVATE_KEY, // Your Sepolia private key
  X_RESERVE_CONTRACT: "0x008888878f94C0d87defdf0B07f46B93C1934442",
  ETH_USDC_CONTRACT: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
  STACKS_DOMAIN: 10003,
  STACKS_RECIPIENT: process.env.STACKS_RECIPIENT, // Your Stacks testnet address
  DEPOSIT_AMOUNT: "1.00",
};

// ABIs
const X_RESERVE_ABI = [
  {
    name: "depositToRemote",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "value", type: "uint256" },
      { name: "remoteDomain", type: "uint32" },
      { name: "remoteRecipient", type: "bytes32" },
      { name: "localToken", type: "address" },
      { name: "maxFee", type: "uint256" },
      { name: "hookData", type: "bytes" },
    ],
    outputs: [],
  },
  {
    name: "getDepositFee",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "remoteDomain", type: "uint32" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ name: "fee", type: "uint256" }],
  },
];

const ERC20_ABI = [
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "success", type: "bool" }],
  },
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "balance", type: "uint256" }],
  },
];

async function bridgeUSDCx() {
  // Setup
  const account = privateKeyToAccount(config.PRIVATE_KEY);
  const client = createWalletClient({
    account,
    chain: sepolia,
    transport: http(config.ETH_RPC_URL),
  });

  const publicClient = createPublicClient({
    chain: sepolia,
    transport: http(config.ETH_RPC_URL),
  });

  console.log(`🔑 Ethereum address: ${account.address}`);

  // Check balances
  const ethBalance = await publicClient.getBalance({ address: account.address });
  console.log(`💰 ETH balance: ${Number(ethBalance) / 1e18} ETH`);

  const usdcBalance = await publicClient.readContract({
    address: `0x${config.ETH_USDC_CONTRACT}`,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [account.address],
  });
  console.log(`💵 USDC balance: ${Number(usdcBalance) / 1e6} USDC`);

  // Approve xReserve
  const amount = parseUnits(config.DEPOSIT_AMOUNT, 6); // USDC has 6 decimals
  console.log(`\n✅ Approving xReserve to spend ${config.DEPOSIT_AMOUNT} USDC...`);

  const approveTx = await client.writeContract({
    address: `0x${config.ETH_USDC_CONTRACT}`,
    abi: ERC20_ABI,
    functionName: "approve",
    args: [`0x${config.X_RESERVE_CONTRACT}`, amount],
  });

  console.log(`⏳ Approval tx: ${approveTx}`);

  await publicClient.waitForTransactionReceipt({ hash: approveTx });
  console.log("✅ Approval confirmed!");

  // Deposit
  const maxFee = await publicClient.readContract({
    address: `0x${config.X_RESERVE_CONTRACT}`,
    abi: X_RESERVE_ABI,
    functionName: "getDepositFee",
    args: [config.STACKS_DOMAIN, amount],
  });
  const remoteRecipient = bytes32FromBytes(
    remoteRecipientCoder.encode(config.STACKS_RECIPIENT)
  );

  console.log(`\n🚀 Bridging ${config.DEPOSIT_AMOUNT} USDC to Stacks...`);
  console.log(`   Recipient: ${config.STACKS_RECIPIENT}`);

  const depositTx = await client.writeContract({
    address: `0x${config.X_RESERVE_CONTRACT}`,
    abi: X_RESERVE_ABI,
    functionName: "depositToRemote",
    args: [
      amount,
      config.STACKS_DOMAIN,
      remoteRecipient,
      `0x${config.ETH_USDC_CONTRACT}`,
      maxFee,
      "0x",
    ],
  });

  console.log(`⏳ Deposit tx: ${depositTx}`);
  console.log(`📊 Track on Etherscan: https://sepolia.etherscan.io/tx/${depositTx}`);
  console.log(`\n✅ USDCx will arrive at ${config.STACKS_RECIPIENT} in ~15 minutes!`);
}

bridgeUSDCx().catch(console.error);
```

**Install dependencies:**
```bash
npm install dotenv viem
```

**Run the bridge:**
```bash
# Set environment variables
export PRIVATE_KEY=your_sepolia_private_key_here
export STACKS_RECIPIENT=ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH

# Run the bridge
node scripts/bridge-usdcx.js
```

#### 4. Wait for USDCx to Arrive

**Usually takes ~15 minutes!**

Check your Stacks wallet after ~15 minutes - you should see the USDCx balance appear.

**Verify on explorer:**
```
https://explorer.stacks.co/address/<YOUR_STACKS_ADDRESS>?chain=testnet
```

---

## 📋 Option 2: Use Testnet Faucet (If Available)

Check if there's a USDCx testnet faucet:

1. Go to: https://faucet.stacks.co/
2. Look for USDCx option
3. Enter your Stacks address
4. Receive testnet USDCx (may be limited)

**Note:** USDCx testnet faucets may have limits or be depleted.

---

## 📋 Option 3: Ask on Discord

The Stacks community is very helpful!

1. Join: https://discord.gg/stacks
2. Go to #dev or #testnet channels
3. Ask: "Can someone send me 10 USDCx on testnet? Here's my address: ST1..."
4. Someone will likely help! 🙏

---

## ✅ Verify You Have USDCx

After bridging, verify:

```bash
# Using Stacks.js
const { StacksTestnet } = require('@stacks/network');

const network = new StacksTestnet();
const address = 'ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH';

// Check balance
const balance = await fetch(
  `https://api.testnet.hiro.so/v2/accounts/${address}?proof=0`
)
  .then(r => r.json())
  .then(data => {
    if (data.fungible_tokens) {
      const usdcx = data.fungible_tokens.find(t =>
        t.symbol.includes('usdcx') || t.symbol.includes('USDCx')
      );
      return usdcx ? Number(usdcx.balance) / 1e6 : 0;
    }
    return 0;
  });

console.log(`USDCx balance: ${balance} USDCx`);
```

---

## 🎯 How Much USDCx Do You Need?

For testing the lending pool:

- **Minimum supply**: 10 USDCx
- **Recommended**: 50-100 USDCx
- **To test borrowing**: Need at least 20-50 USDCx in the pool

---

## 🔄 After You Have USDCx

### 1. Update Your `.env`

```env
VITE_NETWORK=testnet
VITE_STACKS_LENDING_POOL=ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH.lending-pool
```

### 2. Test the Contract

```bash
# Go to the app
npm run dev

# Navigate to /app/supply
# Connect your Stacks wallet
# Supply some USDCx
# Verify it works!
```

---

## 🐛 Troubleshooting

### Issue: "USDCx hasn't arrived yet"

**Solution:** Wait ~15 minutes. The bridging process:
1. Lock USDC on Ethereum
2. Stacks attestation service confirms
3. Mint USDCx on Stacks

This can take ~15 minutes.

### Issue: "Approval failed"

**Solutions:**
- Make sure you have ETH for gas
- Check you have USDC balance
- Try increasing gas limit

### Issue: "Transaction pending"

**Solutions:**
- Check Etherscan: https://sepolia.etherscan.io/tx/<TX_ID>
- Wait for confirmation
- Check you're on Sepolia testnet

---

## 📊 Current Testnet Stats

Check current testnet status:

```
Bridge: Ethereum Sepolia → Stacks Testnet
Status: ✅ Active
Fees: ~0.01 ETH for gas
Time: ~15 minutes
```

---

## 🎉 You're Ready!

Once you have USDCx:

1. ✅ Deploy the lending pool contract
2. ✅ Supply USDCx to the pool
3. ✅ Borrow against collateral
4. ✅ Test the full cycle

**Happy testing! 🚀**

---

## 📚 Additional Resources

- **USDCx Guide:** https://docs.stacks.co/more-guides/bridging-usdcx
- **xReserve Docs:** https://www.circle.com/circle-account/resources/xreserve
- **Stacks Testnet:** https://docs.stacks.co/
- **Faucet:** https://faucet.stacks.co/
