# RelayFall - Cross-Chain Lending Platform

> **🏆 USDCx on Stacks Builder Challenge (Jan 19-25, 2026)**
>
> RelayFall integrates **official Circle USDCx** via xReserve protocol, enabling programmatic bridging from Ethereum USDC to Stacks USDCx for a seamless cross-chain lending experience.

A decentralized lending protocol that enables users to borrow USDCx on Stacks using collateral from other blockchains (BTC, ETH, SOL). Built with React, TypeScript, and integrated with multiple blockchain networks.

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

- **Cross-Chain Collateral**: Use BTC, ETH, SOL, or STX as collateral
- **USDCx Borrowing**: Access Circle-backed USDCx stablecoins on Stacks
- **Multi-Chain Wallet Support**: Connect Stacks, Ethereum, and Solana wallets
- **Real-Time Price Feeds**: Pyth Network oracle integration
- **Supply & Earn**: Supply USDCx to earn yield
- **Advanced UI**: Beautiful, responsive interface built with shadcn/ui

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

The application is configured for **testnet** deployment. Smart contracts need to be deployed before mainnet usage.

### Required Contracts

1. **VaultManager** - Manages collateral positions
2. **LendingPool** - Manages USDCx liquidity
3. **CollateralToken** - Represents cross-chain collateral on Stacks
4. **USDCxToken** - USDCx token contract

### Deployment

See the PRD (`PRD.md`) for smart contract development and deployment roadmap.

## 🔐 Security Considerations

- **Never commit private keys** or sensitive data
- **Use environment variables** for configuration
- **Audit smart contracts** before mainnet deployment
- **Test thoroughly** on testnet first
- **Implement proper access controls** for admin functions

## 🚨 Known Limitations

1. **Smart Contracts**: Need to be deployed (currently using placeholder addresses)
2. **Bitcoin Collateral**: Requires additional bridge integration
3. **Price Feeds**: Pyth integration needs testnet verification
4. **Transaction Monitoring**: Basic implementation, needs enhancement

## 🛣️ Roadmap

### Phase 0: Foundation ✅

- UI Implementation
- Basic wallet connections
- Price oracle integration

### Phase 1: Smart Contracts (Next)

- Deploy VaultManager contract
- Deploy LendingPool contract
- Deploy USDCx integration
- Security audits

### Phase 2: Advanced Features

- Position management UI
- Liquidation system
- Rewards program
- Governance token

### Phase 3: Mainnet Launch

- Final audits
- Mainnet deployment
- Liquidity incentives
- Marketing campaign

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

**Built with ❤️ for the Stacks ecosystem**
