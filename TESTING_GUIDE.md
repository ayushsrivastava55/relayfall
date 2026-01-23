# 🧪 Testing Guide for RelayFall Lending Pool

Complete guide to testing the deployed lending pool contract on Stacks testnet.

## 📋 Test Checklist

- [ ] Contract deployed successfully
- [ ] Can view contract on explorer
- [ ] Test supply function
- [ ] Test borrow function
- [ ] Test repay function
- [ ] Test withdraw function
- [ ] Test health factor calculations
- [ ] Test pool statistics
- [ ] Test error cases

## 🚀 Quick Start Testing

### 1. Get Testnet Assets

**For Stacks:**
- Get STX from: https://faucet.stacks.co/
- Amount: 10,000 STX (for fees)

**For USDCx:**
- Bridge USDC from Ethereum Sepolia to Stacks testnet
- Follow the guide in: `USDCx_BRIDGING_GUIDE.md`

### 2. View Deployed Contract

```bash
# Your contract principal will be like:
ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH.lending-pool

# View on explorer:
https://explorer.stacks.co/txid/<YOUR_DEPLOYMENT_TX>?chain=testnet
```

### 3. Initialize the Contract (First Time Only)

```bash
# Using stacks.js in Node.js
cd /path/to/relayfall
node scripts/init-contract.js
```

This sets the contract owner and initializes state.

## 🔬 Function Testing

### Test 1: Supply USDCx ✅

**Prerequisites:**
- Contract deployed
- You have USDCx in your wallet

**Steps:**
```bash
# 1. Check your USDCx balance
# (Use Hiro Wallet or Stacks.js)

# 2. Supply 10 USDCx
# Transaction call:
contract-call?
  lending-pool
  supply-usdcx
  u10000000  ;; 10 USDCx (6 decimals)
  <USDCX_CONTRACT_PRINCIPAL>

# 3. Check supply position
contract-call?
  lending-pool
  get-user-supply-position
  <YOUR_STACKS_ADDRESS>
```

**Expected Result:**
- ✅ Transaction succeeds
- ✅ Your position is created
- ✅ Pool stats show +10 USDCx supplied

### Test 2: Borrow USDCx ✅

**Prerequisites:**
- Collateral locked on source chain (BTC/ETH/SOL)
- Sufficient USDCx in the pool

**Steps:**
```bash
# Borrow 0.5 USDCx with 1 BTC collateral
contract-call?
  lending-pool
  borrow-usdcx
  u100000000  ;; 1 BTC (8 decimals)
  u"BTC"
  u500000    ;; 0.5 USDCx (6 decimals)
  <USDCX_CONTRACT_PRINCIPAL>
```

**Expected Result:**
- ✅ Transaction succeeds
- ✅ You receive 0.5 USDCx
- ✅ Position shows collateral + borrowed amount
- ✅ Health factor > 1.2 (safe)

### Test 3: Calculate Health Factor ✅

```bash
# Test health factor calculation
contract-call?
  lending-pool
  calculate-potential-health-factor
  u100000000  ;; 1 BTC
  u"BTC"
  u500000    ;; 0.5 USDCx
```

**Expected Result:**
- Returns health factor (e.g., 1.5 for safe position)

### Test 4: Repay Borrowed USDCx ✅

```bash
# Repay 0.2 USDCx
contract-call?
  lending-pool
  repay-usdcx
  <POSITION_ID>
  u200000  ;; 0.2 USDCx (6 decimals)
  <USDCX_CONTRACT_PRINCIPAL>
```

**Expected Result:**
- ✅ Debt reduced by 0.2 USDCx
- ✅ Health factor improves

### Test 5: Withdraw Supplied USDCx ✅

```bash
# Withdraw 5 USDCx
contract-call?
  lending-pool
  withdraw-supply
  u5000000  ;; 5 USDCx (6 decimals)
  <USDCX_CONTRACT_PRINCIPAL>
```

**Expected Result:**
- ✅ You receive 5 USDCx back
- ✅ Plus any earned interest
- ✅ Supply position updated

### Test 6: Get Pool Statistics ✅

```bash
contract-call?
  lending-pool
  get-pool-stats
```

**Expected Result:**
```json
{
  "total-supplied": 10000000,
  "total-borrowed": 500000,
  "utilization-rate": 5,
  "supply-apy": 3500000,
  "borrow-apr": 5000000
}
```

## 🧪 Edge Case Testing

### Test 7: Borrow More Than Available ❌

```bash
contract-call?
  lending-pool
  borrow-usdcx
  u100000000  ;; 1 BTC
  u"BTC"
  u100000000  ;; 100 USDCx (more than available!)
  <USDCX_CONTRACT_PRINCIPAL>
```

**Expected Result:**
- ❌ Transaction fails
- Error: ERR_INSUFFICIENT_LIQUIDITY

### Test 8: Borrow With Low Health Factor ❌

```bash
# Try to borrow at dangerous levels (health factor < 1.2)
contract-call?
  lending-pool
  borrow-usdcx
  u100000000  ;; 1 BTC (~$97,500)
  u"BTC"
  u90000000  ;; 90 USDCx (too much!)
  <USDCX_CONTRACT_PRINCIPAL>
```

**Expected Result:**
- ❌ Transaction fails
- Error: ERR_INSUFFICIENT_COLLATERAL

### Test 9: Withdraw More Than Supplied ❌

```bash
# Try to withdraw more than you supplied
contract-call?
  lending-pool
  withdraw-supply
  u500000000  ;; 500 USDCx (more than available!)
  <USDCX_CONTRACT_PRINCIPAL>
```

**Expected Result:**
- ❌ Transaction fails
- Error: ERR_INSUFFICIENT_FUNDS

### Test 10: Repay More Than Borrowed ❌

```bash
# Try to repay more than debt
contract-call?
  lending-pool
  repay-usdcx
  <POSITION_ID>
  u10000000  ;; More than borrowed amount
  <USDCX_CONTRACT_PRINCIPAL>
```

**Expected Result:**
- ❌ Transaction fails
- Error: ERR_INSUFFICIENT_FUNDS

## 📊 Testing Metrics

Track these metrics during testing:

| Metric | Target | Actual |
|--------|--------|--------|
| Supply Transaction Success Rate | 100% | ____ |
| Borrow Transaction Success Rate | 100% | ____ |
| Health Factor Accuracy | ±0.01 | ____ |
| Interest Calculation | ±0.01% | ____ |
| Error Handling | 100% | ____ |

## 🐛 Common Issues & Solutions

### Issue: "Position not found"
**Solution:** You need to supply USDCx first to create a position.

### Issue: "Insufficient liquidity"
**Solution:** The pool needs more USDCx. Supply more or borrow less.

### Issue: "Insufficient collateral"
**Solution:**
1. Add more collateral
2. Reduce borrow amount
3. Check health factor > 1.2

### Issue: "Not position owner"
**Solution:** Only the position owner can repay or withdraw.

## 📱 Testing with the Frontend

Once the contract is deployed, test with your UI:

1. **Update `.env`:**
```env
VITE_STACKS_LENDING_POOL=ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH.lending-pool
```

2. **Start the app:**
```bash
npm run dev
```

3. **Test the flow:**
- Go to http://localhost:5173/app/supply
- Connect Stacks wallet
- Supply USDCx
- Go to /app/borrow
- Borrow USDCx
- Check your positions

4. **Verify on explorer:**
- Check the transaction on Stacks explorer
- Verify contract state changed
- Confirm balances updated

## 🎓 Testing Checklist

### Basic Functionality
- [ ] Contract deploys successfully
- [ ] Can initialize contract
- [ ] Can supply USDCx
- [ ] Can borrow USDCx
- [ ] Can repay USDCx
- [ ] Can withdraw USDCx
- [ ] Can view pool stats
- [ ] Can view user positions

### Edge Cases
- [ ] Cannot supply 0 amount
- [ ] Cannot borrow 0 amount
- [ ] Cannot borrow more than available
- [ ] Cannot borrow with low health factor
- [ ] Cannot withdraw more than supplied
- [ ] Cannot repay more than borrowed
- [ ] Only owner can initialize
- [ ] Only position owner can modify position

### Integration
- [ ] Frontend can call contract
- [ ] Wallet connection works
- [ ] Transactions display correctly
- [ ] Errors display properly
- [ ] Balances update correctly

## 📈 Performance Testing

Test with multiple operations:

```bash
# Script to test multiple supplies
for i in {1..10}; do
  echo "Supply $i USDCx..."
  contract-call? lending-pool supply-usdcx ...
  sleep 2
done
```

**Metrics to Track:**
- Transaction confirmation time
- Gas usage per transaction
- Contract execution time
- Pool utilization rate

## 🔍 Debugging Failed Transactions

If a transaction fails:

1. **Check the explorer:**
   ```
   https://explorer.stacks.co/txid/<TX_ID>?chain=testnet
   ```

2. **Read the error message:**
   - The contract returns an error code (e.g., u105)
   - Check the error codes in the contract

3. **Common errors:**
   - `u100` - Unauthorized (not owner)
   - `u101` - Insufficient funds
   - `u102` - Invalid amount
   - `u103` - Position not found
   - `u104` - Not position owner
   - `u105` - Insufficient liquidity
   - `u106` - Liquidation failed
   - `u107` - Zero collateral

4. **Enable debug logging:**
   ```bash
   clarinet check --trace
   ```

## ✅ Success Criteria

Your contract is ready for production when:

- ✅ All basic functionality tests pass
- ✅ All edge case tests pass
- ✅ Frontend integration works
- ✅ No critical security issues
- ✅ Gas usage is reasonable
- ✅ Test coverage > 80%

## 🚀 Next Steps After Testing

1. **Document test results**
2. **Fix any bugs found**
3. **Add more features**
4. **Security audit**
5. **Deploy to mainnet**

## 📞 Need Help?

- Check the contract code comments
- Review the deployment guide
- Ask in Stacks Discord: https://discord.gg/stacks
- Open a GitHub issue

---

**Happy Testing! 🧪**
