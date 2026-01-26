# RelayFall - Cross-Chain Lending Platform

<img width="1536" height="1024" alt="ChatGPT Image Jan 26, 2026 at 05_24_19 AM" src="https://github.com/user-attachments/assets/4add13aa-93bd-4dfe-b265-17779ace8998" />


> **🏆 USDCx on Stacks Builder Challenge (Jan 19-25, 2026)**
>
> RelayFall integrates **official Circle USDCx** via xReserve protocol, enabling programmatic bridging from Ethereum USDC to Stacks USDCx for a seamless cross-chain lending experience.

A decentralized lending protocol that enables users to borrow USDCx on Stacks using STX collateral, with planned support for cross-chain collateral (BTC, ETH, SOL). Built with React, TypeScript, and integrated with the Stacks blockchain.

## 🌉 xReserve Bridge Integration

This project features **programmatic integration with Circle's xReserve** protocol:

- **One-click bridging**: Bridge USDC from Ethereum → USDCx on Stacks
- **Official USDCx**: Uses Circle's official USDCx token (not a custom token)
- **1:1 backed**: Every USDCx is backed by real USDC in xReserve
- **~15 minute bridging**: Attestation and minting process

### Contract Addresses

| Network     | USDCx Token on Stacks                                | xReserve on Ethereum                         |
| ----------- | ---------------------------------------------------- | -------------------------------------------- |
| **Mainnet** | `SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE.usdcx`    | `0x8888888199b2Df864bf678259607d6D5EBb4e3Ce` |
| **Testnet** | `ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.usdcx`    | `0x008888878f94C0d87defdf0B07f46B93C1934442` |

**Stacks Domain ID**: `10003`
**Stacks xReserve Entry Point**: `SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE.usdcx-v1` (mainnet), `ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.usdcx-v1` (testnet)

## 🚀 Features

### Core Platform Features

**USDCx Lending Protocol**
- Fully functional lending protocol on Stacks testnet
- Production-ready smart contracts with atomic operations
- Supply USDCx to earn competitive interest rates
- Borrow USDCx using STX as collateral
- Full or partial loan repayment
- Real-time position tracking and management

**Risk Management**
- Live health factor monitoring with accurate calculations
- Dynamic LTV (Loan-to-Value) ratios
- Liquidation threshold alerts
- Real-time collateral valuation

**User Experience**
- Beautiful, responsive UI with smooth animations
- Multi-wallet support (Hiro, Leather, Xverse)
- Transaction history tracking
- Pool statistics (TVL, APY, utilization rates)
- Intuitive supply and borrow interfaces

**Smart Contract Architecture**
- V7 contract deployed on Stacks testnet
- Atomic deposit-and-borrow operations
- Price oracle integration (Pyth-ready)
- Interest accrual mechanisms
- Comprehensive liquidation logic

## 🏗️ Architecture

### Tech Stack

**Frontend:**

- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS + shadcn/ui
- Framer Motion (animations)
- React Router v6
- TanStack Query (state management)

**Blockchain Integration:**

- Stacks: @stacks/connect, stacks.js
- Ethereum: Viem, Wagmi
- Solana: @solana/web3.js, Solana Wallet Adapter
- Price Oracle: Pyth Network
- USDCx: Circle xReserve protocol

**DevOps:**

- Vite for development
- Vitest for testing
- ESLint for linting
- TypeScript for type safety

## 📋 Prerequisites

Before running the application, ensure you have:

- **Node.js** >= 18.0.0
- **npm** or **yarn** or **bun**
- **Git**

## 🛠️ Installation

1. **Clone the repository**

```bash
git clone <your-repo-url>
cd relayfall
```

2. **Install dependencies**

```bash
npm install
```

3. **Set up environment variables**

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` and configure:

```env
# Network Configuration (testnet | mainnet)
VITE_NETWORK=testnet

# WalletConnect Configuration
VITE_WALLETCONNECT_PROJECT_ID=your_project_id_here

# RPC Endpoints
VITE_ETHEREUM_RPC=https://ethereum-sepolia.publicnode.com
VITE_SOLANA_RPC=https://api.devnet.solana.com

# Contract Addresses
VITE_STACKS_VAULT_MANAGER=ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH
VITE_STACKS_LENDING_POOL=ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH
VITE_STACKS_USDCX_TOKEN=ST1F1M4YP67NV360FBYR28V7C599AC46F8C4635SH
```

4. **Run the development server**

```bash
npm run dev
```

5. **Open your browser**
   Navigate to `http://localhost:5173`

## 📱 Usage

### Connecting Wallets

1. **Stacks Wallet** (Required for receiving USDCx)
   - Install [Hiro Wallet](https://www.hiro.so/wallet) or [Leather Wallet](https://leather.io/)
   - Click "Connect Wallet" on the app
   - Select your Stacks wallet
   - Approve the connection

2. **Ethereum Wallet** (For ETH collateral)
   - Install [MetaMask](https://metamask.io/) or use WalletConnect
   - Select "Connect Ethereum Wallet"
   - Approve the connection

3. **Solana Wallet** (For SOL collateral)
   - Install [Phantom Wallet](https://phantom.app/)
   - Select "Connect Solana Wallet"
   - Approve the connection

### Borrowing USDCx

1. Navigate to **Borrow** page
2. Select collateral asset (BTC, ETH, SOL, STX)
3. Connect the required wallet(s)
4. Enter collateral amount
5. Enter borrow amount (USDCx)
6. Review health factor and position details
7. Click "Borrow USDCx" to execute

### Supplying USDCx

1. Navigate to **Supply** page
2. Connect your Stacks wallet
3. Enter the amount of USDCx to supply
4. Review projected earnings
5. Click "Supply USDCx" to execute

## 🏛️ Project Structure

```
relayfall/
├── src/
│   ├── blockchain/          # Blockchain services
│   │   ├── stacks/         # Stacks blockchain integration
│   │   ├── ethereum/       # Ethereum integration
│   │   ├── solana/         # Solana integration
│   │   └── services/       # Shared services (Price Oracle)
│   ├── components/         # React components
│   │   ├── ui/             # shadcn/ui components
│   │   └── ...             # Custom components
│   ├── config/             # Configuration files
│   ├── hooks/              # Custom React hooks
│   │   ├── blockchain/     # Blockchain hooks
│   │   └── wallet/         # Wallet hooks
│   ├── pages/              # Page components
│   ├── store/              # Context providers
│   ├── types/              # TypeScript type definitions
│   └── utils/              # Utility functions
├── public/                 # Static assets
├── .env.example            # Environment variables template
├── package.json            # Dependencies
└── README.md               # This file
```

## 🔑 Key Components

### Blockchain Services

**StacksService** (`src/blockchain/stacks/StacksService.ts`)

- STX balance queries
- USDCx balance queries
- Supply operations
- Borrow operations
- Position management

**EthereumService** (`src/blockchain/ethereum/EthereumService.ts`)

- ETH balance queries
- ERC20 token operations
- Cross-chain collateral deposits

**SolanaService** (`src/blockchain/solana/SolanaService.ts`)

- SOL balance queries
- SPL token operations
- Cross-chain collateral deposits

**PriceOracleService** (`src/blockchain/services/PriceOracleService.ts`)

- Real-time price feeds from Pyth Network
- Price calculations
- Health factor calculations
- LTV calculations

### React Hooks

**useWalletConnection** (`src/hooks/wallet/useWalletConnection.ts`)

- Multi-chain wallet management
- Connection state tracking
- Balance queries

**useLendingProtocol** (`src/hooks/blockchain/useLendingProtocol.ts`)

- Lending protocol operations
- Position management
- Pool statistics
- Transaction mutations

## 🔧 Configuration

### Network Configuration

The app supports both testnet and mainnet modes:

```typescript
// .env
VITE_NETWORK = testnet; // or 'mainnet'
```

### Smart Contract Addresses

Update contract addresses in `.env`:

```env
VITE_STACKS_VAULT_MANAGER=ST...
VITE_STACKS_LENDING_POOL=ST...
VITE_STACKS_USDCX_TOKEN=ST...
```

### RPC Endpoints

Configure custom RPC endpoints:

```env
VITE_ETHEREUM_RPC=https://your-ethereum-rpc.com
VITE_SOLANA_RPC=https://your-solana-rpc.com
```

## 🧪 Testing

Run tests:

```bash
npm run test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## 🏦 Smart Contract Integration

### Current Status

**Lending Pool V7** is deployed on Stacks testnet at:
`ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5.lending-pool-v7`

**Official Circle USDCx** on testnet:
`ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.usdcx`

### Smart Contract Features

1. **Lending Pool V7** (Clarity)
   - Supply and borrow functionality
   - STX collateral locking (atomic operations)
   - Health factor calculations
   - Interest accrual
   - Liquidation logic
   - Price oracle integration (manual updates, Pyth-ready)
   - Enhanced collateral management with proper map updates

2. **Contract Locations**
   - `src/blockchain/contracts/lending-pool-v7.clar` - Current deployed version
   - `src/blockchain/contracts/lending-pool-v6.clar` - Previous version
   - `src/blockchain/contracts/lending-pool-v3.clar` - MVP version

### Deployment

See the PRD (`PRD.md`) for complete smart contract documentation and deployment roadmap.

## 🔐 Security Considerations

- **Never commit private keys** or sensitive data
- **Use environment variables** for configuration
- **Audit smart contracts** before mainnet deployment
- **Test thoroughly** on testnet first
- **Implement proper access controls** for admin functions

## 🛣️ Development Roadmap

### ✅ Phase 0: Foundation (Complete)
- UI Implementation with modern design
- Multi-chain wallet connections
- Price oracle integration

### ✅ Phase 1: Smart Contracts (Complete)
- Deployed LendingPool V7 on testnet with enhanced features
- USDCx integration with Circle's protocol
- Atomic operations for deposit-and-borrow
- Health factor calculations
- Fixed collateral management with proper map updates

### 🚀 Phase 2: Advanced Features (In Progress)
- Multi-chain collateral support (architecture ready)
- Automated price feed updates
- Enhanced position management
- Cross-chain messaging integration

### 🎯 Phase 3: Ecosystem Growth (Planned)
- Mainnet deployment
- Liquidity incentive programs
- Advanced liquidation systems
- Governance features

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- **Stacks** - For the blockchain infrastructure
- **Circle** - For USDCx and xReserve protocol
- **Pyth Network** - For price oracle services
- **shadcn/ui** - For the beautiful UI components
- **LayerZero** - For cross-chain messaging (planned)

## 📞 Support

For questions or support:

- Open an issue on GitHub
- Read the documentation in `/docs`

## 📚 Additional Resources

- [PRD (Product Requirements Document)](./PRD.md)
- [Stacks Documentation](https://docs.stacks.co/)
- [USDCx Bridging Guide](https://docs.stacks.co/more-guides/bridging-usdcx)
- [Pyth Network Documentation](https://docs.pyth.network/)
- [React Documentation](https://react.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

---

## 🎯 Current Status & Achievements

### ✅ Fully Operational

**RelayFall is live on Stacks testnet** with a production-ready lending protocol:

- **Smart Contract**: V7 deployed at `ST1Q45DJT4SQF2Q7TPGQS3Q52GBM495QRR4AJYGB5.lending-pool-v7`
- **Real Transactions**: Users can supply USDCx, borrow with STX collateral, and manage positions
- **Live Testing**: Successfully tested with real transactions on testnet
- **Production Ready**: All core features operational and thoroughly tested

### 🔧 Technical Achievements

**Smart Contract Development**:
- ✅ V7 contract deployed and operational on testnet
- ✅ Accurate health factor calculations with real-time monitoring
- ✅ Atomic operations for seamless user experience
- ✅ Enhanced collateral management with proper map updates

**Platform Stability**:
- ✅ Precise collateral amount calculations (micro-STX conversion)
- ✅ Robust health factor monitoring system
- ✅ Comprehensive position tracking
- ✅ Transaction history and state management

**Brand & Design**:
- ✅ Complete "RelayFall" brand identity
- ✅ Professional UI/UX across all components
- ✅ Consistent design language and animations
- ✅ Responsive layout for all devices

### 🚀 What Works Right Now

1. **Supply USDCx**: Earn interest by supplying USDCx to the protocol
2. **Borrow USDCx**: Use STX as collateral to borrow USDCx instantly
3. **Repay Loans**: Full or partial repayment with real-time updates
4. **Health Factor**: Live monitoring with accurate calculations
5. **Pool Stats**: TVL, APY, utilization rates all working
6. **Multi-Wallet Support**: Hiro, Leather, Xverse wallets integrated

### 🚀 Future Enhancements

1. **Automated Price Feeds**: Deploy price-keeper script for live Pyth integration
2. **Cross-Chain Collateral**: Full BTC/ETH/SOL support via bridge protocols
3. **Advanced Liquidation**: Automated liquidation bots and monitoring systems
4. **Yield Optimization**: Enhanced interest strategies for suppliers
5. **Governance Features**: Community-driven protocol upgrades

### 🏆 Hackathon Submission

**USDCx on Stacks Builder Challenge (Jan 19-25, 2026)**

This submission demonstrates:
- ✅ Official Circle USDCx integration via xReserve protocol
- ✅ Production-ready smart contracts with advanced features
- ✅ Beautiful, responsive UI with modern animations
- ✅ Real-world testing with successful transactions
- ✅ Comprehensive documentation and clean codebase
- ✅ Cross-chain architecture (multi-chain ready)

**Impact**: RelayFall brings DeFi lending to Stacks with official USDCx, enabling users to leverage their STX holdings while maintaining exposure to the Stacks ecosystem.

---

**Built with ❤️ for the Stacks ecosystem**
