# RelayFall - Quick Start Guide

Get up and running with RelayFall in 5 minutes!

## 🚀 Quick Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
VITE_NETWORK=testnet
VITE_WALLETCONNECT_PROJECT_ID=your_project_id_here
```

### 3. Start Development Server
```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## 📱 Testing the App

### Connect Wallets

1. **Stacks Wallet** (Required)
   - Install [Hiro Wallet](https://www.hiro.so/wallet)
   - Click "Connect Wallet" → Select Hiro
   - Approve connection

2. **Ethereum Wallet** (Optional, for ETH collateral)
   - Install [MetaMask](https://metamask.io)
   - Click "Connect Ethereum Wallet" on Borrow page
   - Approve connection

3. **Solana Wallet** (Optional, for SOL collateral)
   - Install [Phantom](https://phantom.app)
   - Click "Connect Solana Wallet" on Borrow page
   - Approve connection

### Try the Features

1. **Dashboard** (`/app`)
   - View protocol statistics
   - See pool metrics
   - Check your positions

2. **Borrow USDCx** (`/app/borrow`)
   - Select collateral (BTC, ETH, SOL, STX)
   - Enter amounts
   - Review health factor
   - Execute borrow transaction

3. **Supply USDCx** (`/app/supply`)
   - Enter USDCx amount
   - See projected earnings
   - Execute supply transaction

## 🏗️ What's Included

### ✅ Fully Functional
- ✅ Multi-chain wallet connection (Stacks, Ethereum, Solana)
- ✅ Real-time price feeds (Pyth Network)
- ✅ Borrow UI with health factor calculations
- ✅ Supply UI with APY projections
- ✅ Cross-chain collateral support (BTC, ETH, SOL, STX)
- ✅ Responsive design with dark mode
- ✅ Transaction status tracking
- ✅ Error handling and user feedback

### 🔨 Ready for Integration
- Smart contract interfaces defined
- Transaction flows implemented
- Price oracle service ready
- Wallet management system
- Position tracking structure

### 📋 What Needs Smart Contracts
The UI is complete and functional, but requires smart contract deployment for:
- Actual borrowing operations
- Real USDCx transfers
- Position storage on-chain
- Liquidation mechanics

## 🎯 Next Steps

### For Development
1. Deploy smart contracts to testnet
2. Update contract addresses in `.env`
3. Test full transaction flows
4. Run security audits

### For Mainnet Launch
1. Complete smart contract audits
2. Deploy to mainnet
3. Update `.env` with mainnet configs
4. Launch with liquidity incentives

## 🔧 Troubleshooting

### Wallet Connection Issues
- **Stacks**: Make sure Hiro Wallet is unlocked and on testnet
- **Ethereum**: Check MetaMask is on Sepolia testnet
- **Solana**: Ensure Phantom is on Devnet

### Build Errors
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Price Feed Issues
- Pyth Network requires testnet access
- Prices update every 3 seconds
- Check browser console for errors

## 📚 Learn More

- **Full Documentation**: See [README.md](./README.md)
- **PRD**: See [PRD.md](./PRD.md) for detailed requirements
- **Stacks Docs**: https://docs.stacks.co/
- **USDCx Guide**: https://docs.stacks.co/more-guides/bridging-usdcx

## 💡 Tips

- Start with **STX collateral** (no cross-chain needed)
- Use **testnet** for development and testing
- Monitor health factor when borrowing (keep > 1.5)
- Check gas fees before executing transactions
- Read transaction details carefully before confirming

## 🆘 Need Help?

1. Check the [README.md](./README.md) for detailed documentation
2. Review the [PRD.md](./PRD.md) for architecture details
3. Open an issue on GitHub
4. Join our community Discord

---

**Happy Building! 🚀**
