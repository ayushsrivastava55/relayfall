# Product Requirements Document (PRD)
## RelayFall - Cross-Chain Loan Platform

**Version:** 1.0
**Date:** January 17, 2026
**Status:** Draft

---

## Executive Summary

RelayFall is a decentralized lending protocol that enables users to borrow USDCx on Stacks using collateral from other blockchains. The platform leverages Circle's xReserve bridging protocol to offer innovative cross-chain lending products, addressing the fragmented liquidity problem in DeFi while providing Stacks users access to stablecoin liquidity.

### Key Value Propositions
- **Cross-Chain Collateral:** Use BTC, ETH, SOL, and other assets as collateral from their native chains
- **USDCx Borrowing:** Access Circle-backed USDCx stablecoins on Stacks
- **Capital Efficiency:** Competitive LTV ratios and interest rates
- **Non-Custodial:** Users maintain control of their assets throughout the lending process

---

## Market Analysis

### Target Market
- **Primary:** Stacks ecosystem users seeking access to stablecoin liquidity
- **Secondary:** Bitcoin, Ethereum, and Solana holders looking to leverage their assets without selling
- **Tertiary:** DeFi users seeking yield opportunities through supplying USDCx

### Competitive Landscape

#### Direct Competitors

**1. Radiant Capital**
- **Strengths:** True omnichain lending via LayerZero, unified liquidity across Arbitrum/Base/BNB
- **Weaknesses:** Complex UX, no native Stacks support
- **Key Differentiator for RelayFall:** Native Stacks integration with USDCx

**2. Aave v3**
- **Strengths:** Market leader, institutional-grade liquidity, multi-chain support
- **Weaknesses:** No cross-chain collateral (single chain per position), no Stacks support
- **Key Differentiator for RelayFall:** Cross-chain collateral capability, Stacks-first approach

**3. Compound V3**
- **Strengths:** Robust risk management, USDC borrowing
- **Weaknesses:** Ethereum-centric, limited cross-chain functionality
- **Key Differentiator for RelayFall:** Multi-chain collateral from native chains

#### Indirect Competitors
- **Venus Protocol** (BNB Chain)
- **Morpho Protocol** (Enhanced capital efficiency)
- **Stargate Finance** (Cross-chain liquidity transfers)

### Market Trends (2026)
1. **Cross-chain liquidity aggregation** becoming standard
2. **RWA (Real World Asset) tokenization** growing in DeFi
3. **Intent-centric protocols** improving UX
4. **Institutional adoption** driving demand for stablecoin lending
5. **Multi-chain protocol compatibility** expected by users

---

## Product Requirements

### Core Features

#### 1. Cross-Chain Collateral Deposits
**Priority:** P0 (Critical)
**Description:** Users deposit collateral from native chains (BTC, ETH, SOL) which is locked in smart contracts and represented on Stacks

**Requirements:**
- Support BTC (via Bitcoin network)
- Support ETH (via Ethereum mainnet and L2s)
- Support SOL (via Solana)
- Support STX (native Stacks)
- Real-time price feeds for collateral valuation
- Secure cross-chain messaging for collateral lock confirmation
- Collateral lock/unlock transaction tracking

**Technical Implementation:**
```
Flow:
1. User initiates collateral deposit on source chain
2. Collateral locked in source chain contract
3. Cross-chain message sent via bridge (LayerZero/Wormhole)
4. Stacks contract mints "collateral token" representing locked asset
5. Credit line opened on Stacks based on LTV ratio
```

#### 2. USDCx Borrowing
**Priority:** P0 (Critical)
**Description:** Users borrow USDCx against their cross-chain collateral up to the LTV limit

**Requirements:**
- Instant borrowing against available collateral
- Borrow limit based on real-time collateral value × LTV
- Support for variable interest rates
- Minimum borrow amount: 10 USDCx
- Automatic health factor monitoring
- Borrow transaction fee estimation

**LTV Ratios:**
- BTC: 75%
- ETH: 80%
- SOL: 70%
- STX: 65%

#### 3. USDCx Supply & Yield
**Priority:** P0 (Critical)
**Description:** Users supply USDCx to the lending pool to earn interest from borrowers

**Requirements:**
- Deposit USDCx to liquidity pool
- Earn variable APY based on utilization rate
- Withdraw anytime (subject to liquidity availability)
- Real-time APY calculation and display
- Supply position tracking

**Interest Rate Model:**
```
Base Rate: 2%
Kink1: 80% utilization → 10% APY
Kink2: 90% utilization → 25% APY
Max Rate: 50% APY
```

#### 4. Position Management
**Priority:** P0 (Critical)
**Description:** Users manage their active borrowing positions

**Requirements:**
- View all active positions (collateral + borrowed amounts)
- Add more collateral to existing positions
- Repay borrowed USDCx (partial or full)
- Withdraw collateral (after repaying debt)
- Real-time health factor monitoring
- Liquidation risk warnings

**Health Factor Formula:**
```
Health Factor = (Collateral Value × LTV) / Borrowed Value
Safe: > 2.0
Warning: 1.5 - 2.0
Danger: < 1.5 (at risk of liquidation)
```

#### 5. Liquidation System
**Priority:** P0 (Critical)
**Description:** Underwater positions are liquidated to protect the protocol

**Requirements:**
- Automatic liquidation trigger when health factor < 1.2
- Liquidators can repay debt and receive discounted collateral
- Liquidation bonus: 5-10%
- Collateral unlock mechanism for liquidators
- Liquidation event notifications

**Liquidation Flow:**
```
1. Health factor drops below threshold
2. Liquidator calls liquidation function
3. Liquidator repays USDCx debt
4. Collateral token burned on Stacks
5. Cross-chain message sent to unlock collateral on source chain
6. Liquidator receives collateral at discount
```

#### 6. Wallet Integration
**Priority:** P0 (Critical)
**Description:** Multi-chain wallet connection and transaction signing

**Requirements:**
- **Stacks:** Hiro Wallet, Leather Wallet, Xverse
- **Ethereum:** MetaMask, WalletConnect, Rainbow
- **Bitcoin:** UniSat, Ordinals Wallet (for inscriptions)
- **Solana:** Phantom, Solflare
- Simultaneous multi-chain wallet connection
- Transaction signing across chains
- Balance tracking across all connected wallets

#### 7. Price Oracle
**Priority:** P0 (Critical)
**Description:** Real-time price feeds for collateral valuation

**Requirements:**
- Integration with Stacks oracle (Pyth/Chainlink)
- Price updates every 3 seconds
- Support for BTC, ETH, SOL, STX, USDCx
- Price deviation alerts (>5% change)
- Fallback price sources for redundancy

#### 8. Cross-Chain Bridge Integration
**Priority:** P0 (Critical)
**Description:** Secure cross-chain messaging for collateral operations

**Requirements:**
- **Primary Bridge:** LayerZero (for EVM chains + Stacks)
- **Secondary Bridge:** Wormhole (backup)
- Message delivery confirmation
- Failed message retry mechanism
- Relayer network monitoring
- Gas estimation for cross-chain transactions

---

### Secondary Features (Future Phases)

#### 9. Multi-Asset Collateral
**Priority:** P1 (High)
**Description:** Allow multiple collateral types in a single position

**Requirements:**
- Combine BTC + ETH + SOL in one position
- Weighted average LTV calculation
- Individual collateral withdrawal
- Portfolio-level health factor

#### 10. Leveraged Yield Farming
**Priority:** P1 (High)
**Description:** Borrow to supply recursively for leveraged positions

**Requirements:**
- Auto-compound strategy
- Leverage up to 3x
- Risk-adjusted returns calculator
- Automatic deleveraging on risk threshold

#### 11. Governance Token
**Priority:** P2 (Medium)
**Description:** Protocol governance and incentive alignment

**Requirements:**
- Token distribution model
- Voting on protocol parameters
- Fee sharing for token holders
- Staking for boosted rewards

#### 12. Rewards Program
**Priority:** P2 (Medium)
**Description:** Incentivize early adopters and liquidity providers

**Requirements:**
- Supply-side rewards (RELAY token)
- Borrow-side incentives (early bird)
- Referral program
- Trading competition incentives

---

## Technical Architecture

### Smart Contract Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Stacks Chain                            │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │ VaultManager │      │ LendingPool  │                    │
│  │              │      │              │                    │
│  │ - Lock       │      │ - Supply     │                    │
│  │   collateral │      │ - Borrow     │                    │
│  │ - Mint       │      │ - Repay      │                    │
│  │   cTokens    │      │ - Withdraw   │                    │
│  └──────┬───────┘      └──────┬───────┘                    │
│         │                     │                              │
│         └──────────┬──────────┘                             │
│                    │                                         │
│            ┌───────▼────────┐                               │
│            │  PriceOracle   │                               │
│            │  - Pyth/       │                               │
│            │    Chainlink   │                               │
│            └────────────────┘                               │
│                                                             │
│  ┌─────────────────────────────────────────────────┐      │
│  │           LiquidationEngine                      │      │
│  │  - Check health factors                         │      │
│  │  - Execute liquidations                         │      │
│  │  - Distribute rewards                           │      │
│  └─────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────┘
                          ▲
                          │ Cross-Chain Messaging
                          │ (LayerZero/Wormhole)
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              Source Chains (BTC/ETH/SOL)                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │ BTC Collateral│     │ ETH Collateral│                    │
│  │ Contract     │      │ Contract     │                    │
│  └──────────────┘      └──────────────┘                    │
│                                                               │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │ SOL Collateral│     │ STX Collateral│                    │
│  │ Contract     │      │ Contract     │                    │
│  └──────────────┘      └──────────────┘                    │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Frontend Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      React Frontend                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │  Landing     │      │   Dashboard  │                    │
│  │  Page        │      │   /app       │                    │
│  └──────────────┘      └──────────────┘                    │
│                                                               │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │  Supply      │      │   Borrow     │                    │
│  │  /app/supply │      │   /app/borrow│                    │
│  └──────────────┘      └──────────────┘                    │
│                                                               │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │  Markets     │      │  Positions   │                    │
│  │  /app/markets│      │  /app/positions│                   │
│  └──────────────┘      └──────────────┘                    │
│                                                               │
└─────────────────────────────────────────────────────────────┘
                          ▲
                          │ API Calls
                          │
┌─────────────────────────────────────────────────────────────┐
│                    Backend Services                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │  Stacks.js   │      │  Viem/       │                    │
│  │  Provider    │      │  Ethers.js   │                    │
│  └──────────────┘      └──────────────┘                    │
│                                                               │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │  Indexer     │      │  Price Feed  │                    │
│  │  (Hirosystems)│     │  Service     │                    │
│  └──────────────┘      └──────────────┘                    │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Key Integrations

**1. Circle xReserve**
- USDC to USDCx bridging
- Domain ID: 10003 (Stacks)
- Contracts already deployed on mainnet

**2. LayerZero**
- Cross-chain messaging
- Endpoint on Stacks
- Endpoints on ETH, BTC (via Merlin), SOL

**3. Pyth Network**
- Price oracle for Stacks
- Real-time price feeds
- Low-latency updates

**4. Hiro Systems**
- stacks.js SDK
- API services
- Block explorer

---

## User Flows

### Flow 1: Cross-Chain Borrowing

```
1. User lands on homepage (/)
   ↓
2. User clicks "Connect Wallet"
   ↓
3. User selects Stacks wallet (Hiro/Leather)
   ↓
4. User navigates to /app/borrow
   ↓
5. User selects collateral type (BTC/ETH/SOL/STX)
   ↓
6. User connects source chain wallet
   - MetaMask for ETH
   - Phantom for SOL
   - UniSat for BTC
   ↓
7. User enters collateral amount
   ↓
8. System displays:
   - Collateral value in USD
   - Max borrowable amount (LTV)
   - Current borrow APR
   ↓
9. User enters borrow amount (USDCx)
   ↓
10. System calculates:
    - Health factor
    - Liquidation price
    - Monthly interest payment
    ↓
11. User reviews and confirms
    ↓
12. Transaction Flow:
    a. User approves collateral spend on source chain
    b. Collateral locked in source chain contract
    c. LayerZero message sent to Stacks
    d. VaultManager mints cToken on Stacks
    e. LendingPool mints USDCx to user
    ↓
13. Position created successfully
    ↓
    
14. User redirected to /app/positions
```

### Flow 2: Supplying USDCx

```
1. User connects Stacks wallet
   ↓
2. User navigates to /app/supply
   ↓
3. User enters supply amount (USDCx)
   ↓
4. System displays:
   - Current supply APY
   - Projected earnings (daily/monthly/yearly)
   - Pool utilization
   ↓
5. User approves USDCx spend
   ↓
6. User supplies USDCx to LendingPool
   ↓
7. User receives sTokens (supply tokens)
   ↓
8. Earnings accumulate automatically
   ↓
9. User can withdraw anytime (+ earned interest)
```

### Flow 3: Liquidation

```
1. Health factor drops below 1.2
   ↓
2. Position flagged for liquidation
   ↓
3. Liquidator discovers position
   ↓
4. Liquidator repays USDCx debt
   ↓
5. System burns cTokens
   ↓
6. LayerZero message to unlock collateral
   ↓
7. Collateral transferred to liquidator
   ↓
8. Liquidator receives:
   - Collateral at discount (liquidation bonus)
   - Remaining collateral sent to user
```

---

## Risk Management

### Smart Contract Risks
**Mitigation:**
- Multiple audits (OpenZeppelin, Trail of Bits)
- Bug bounty program (Immunefi)
- Time-locked governance
- Emergency pause mechanism
- Circuit breakers for unusual activity

### Oracle Risks
**Mitigation:**
- Multiple price sources (Pyth + Chainlink)
- Price deviation thresholds (>5% triggers pause)
- Stale price detection
- Manual override capability

### Liquidation Risks
**Mitigation:**
- Conservative liquidation threshold (1.2)
- Gradual liquidation (partial at first)
- Liquidator incentives (5-10% bonus)
- Automated liquidation bots

### Cross-Chain Bridge Risks
**Mitigation:**
- Dual bridge architecture (LayerZero + Wormhole)
- Message delivery confirmation
- Timeout mechanisms
- Manual fund recovery process

### Market Risks
**Mitigation:**
- Dynamic interest rates
- LTV adjustments based on volatility
- Circuit breakers on extreme price moves
- Insurance fund (protocol revenue)

---

## Security Requirements

### Smart Contract Security
- **Audits:** Minimum 2 independent audits before mainnet
- **Test Coverage:** >95% code coverage
- **Formal Verification:** Critical functions verified
- **Bug Bounty:** $500K bounty pool
- **Monitoring:** 24/7 on-chain monitoring

### Frontend Security
- **Penetration Testing:** Third-party security assessment
- **Dependency Scanning:** Regular automated scans
- **Secure Headers:** CSP, XSS protection
- **Wallet Connection:** Secure wallet communication
- **Input Validation:** All user inputs validated

### Operational Security
- **Key Management:** HSM for private keys
- **Access Control:** Multi-sig for admin functions
- **Incident Response:** Documented response plan
- **Regular Backups:** Database and configuration backups

---

## Performance Requirements

### Latency
- **Page Load:** <2 seconds (First Contentful Paint)
- **Transaction Submission:** <5 seconds
- **Price Updates:** <3 seconds
- **Cross-Chain Messaging:** 5-15 minutes (depends on chains)

### Throughput
- **Concurrent Users:** 10,000+
- **Transactions/Day:** 100,000+
- **API Requests/Second:** 1,000+

### Availability
- **Uptime Target:** 99.9%
- **Downtime Budget:** 8.76 hours/year
- **Recovery Time:** <1 hour for critical issues

---

## Compliance & Legal

### Regulatory Considerations
- **KYC/AML:** Optional for institutional users
- **Securities Laws:** Consult with legal counsel
- **Tax Reporting:** Integrate with tax tools (CoinTracker, Koinly)
- **Jurisdiction:** Consider geographic restrictions

### Disclaimer Requirements
- Smart contract risk disclaimer
- Asset volatility warning
- Liquidation risk explanation
- Cross-chain bridge risks
- No guarantee of returns

---

## Success Metrics (KPIs)

### Launch Targets (Month 1-3)
- **Total Value Locked (TVL):** $1M+
- **Active Users:** 500+
- **Total Borrowed:** $500K+
- **Total Supplied:** $750K+
- **Cross-Chain Positions:** 100+

### Growth Targets (Month 4-6)
- **TVL:** $5M+
- **Active Users:** 2,000+
- **Monthly Volume:** $2M+
- **Supply APY:** 5-8%
- **Borrow APR:** 8-12%

### Product Metrics
- **Wallet Connection Success Rate:** >95%
- **Transaction Success Rate:** >98%
- **Average Time to Borrow:** <3 minutes
- **User Retention (D30):** >40%
- **Liquidation Rate:** <2% of positions

### Security Metrics
- **Zero Critical Bugs:** No critical vulnerabilities
- **Audit Score:** >90/100
- **Bug Bounty Response:** <48 hours

---

## Development Phases

### Phase 0: Foundation (Weeks 1-2)
**Status:** ✅ Complete (Current UI only)

**Completed:**
- Landing page with all sections
- Dashboard UI
- Borrow page UI
- Supply page UI
- Markets page UI
- Basic navigation and routing
- Design system with shadcn/ui

### Phase 1: Smart Contract Development (Weeks 3-8)

**Week 3-4: Core Contracts**
- [ ] VaultManager (Clarity)
- [ ] LendingPool (Clarity)
- [ ] CollateralToken (Clarity)
- [ ] PriceOracle integration

**Week 5-6: Cross-Chain Bridges**
- [ ] Source chain contracts (ETH, BTC, SOL)
- [ ] LayerZero integration
- [ ] Message verification logic

**Week 7-8: Advanced Features**
- [ ] LiquidationEngine
- [ ] InterestRateModel
- [ ] RewardDistributor (for future token)

**Deliverables:**
- Deployed contracts on testnet
- Unit tests (>95% coverage)
- Integration tests

### Phase 2: Backend Integration (Weeks 9-12)

**Week 9-10: Blockchain Integration**
- [ ] Stacks.js integration
- [ ] Viem (Ethereum) integration
- [ ] Solana web3.js integration
- [ ] Multi-chain wallet connection

**Week 11: Oracle & Indexer**
- [ ] Pyth price feed integration
- [ ] Hiro Systems API indexer
- [ ] Real-time price service

**Week 12: Backend API**
- [ ] REST/GraphQL API
- [ ] Transaction queue service
- [ ] Notification service

**Deliverables:**
- Working multi-chain connections
- Real-time price updates
- Testnet transaction execution

### Phase 3: Frontend Features (Weeks 13-16)

**Week 13-14: Core Functionality**
- [ ] Wallet connection logic
- [ ] Real collateral deposit flow
- [ ] Real USDCx borrowing flow
- [ ] Real USDCx supply flow

**Week 15-16: Advanced UI**
- [ ] Position management (add collateral, repay, withdraw)
- [ ] Liquidation interface
- [ ] Transaction history
- [ ] Health factor monitoring

**Deliverables:**
- Full-featured lending protocol
- Real transactions working end-to-end
- Portfolio tracking

### Phase 4: Testing & Security (Weeks 17-20)

**Week 17-18: Testing**
- [ ] End-to-end testing
- [ ] Load testing (10K concurrent users)
- [ ] Security penetration testing
- [ ] User acceptance testing (UAT)

**Week 19-20: Audits**
- [ ] Smart contract audit #1
- [ ] Smart contract audit #2
- [ ] Frontend security audit
- [ ] Bug fixes from audit findings

**Deliverables:**
- 2 completed audits
- Security scorecard
- Test report

### Phase 5: Launch Preparation (Weeks 21-24)

**Week 21-22: Final Prep**
- [ ] Mainnet deployment
- [ ] DNS & SSL configuration
- [ ] Monitoring & alerting setup
- [ ] Incident response playbook

**Week 23-24: Marketing & Community**
- [ ] Website content polish
- [ ] Documentation completion
- [ ] Community channels setup (Discord, Telegram)
- [ ] Announcement blog posts

**Deliverables:**
- Production-ready protocol
- Launch campaign
- Community ready

### Phase 6: Post-Launch (Week 25+)

**Ongoing Activities:**
- [ ] Monitor protocol health
- [ ] Respond to incidents
- [ ] Implement user feedback
- [ ] Add new collateral types
- [ ] Optimize gas fees
- [ ] Expand to new chains

---

## Technology Stack

### Smart Contracts
- **Stacks:** Clarity
- **Ethereum:** Solidity 0.8+
- **Solana:** Rust/Anchor
- **Cross-Chain:** LayerZero V2, Wormhole

### Frontend
- **Framework:** React 18 + Vite
- **Language:** TypeScript
- **Styling:** Tailwind CSS + shadcn/ui
- **State Management:** TanStack Query
- **Routing:** React Router v6
- **Animations:** Framer Motion
- **Charts:** Recharts

### Backend
- **Stacks Interaction:** stacks.js
- **Ethereum Interaction:** Viem
- **Solana Interaction:** @solana/web3.js
- **API:** Node.js + Express (or Hono for edge)
- **Database:** PostgreSQL (with Drizzle ORM)
- **Caching:** Redis
- **Queue:** BullMQ (for transaction processing)

### DevOps
- **Hosting:** Vercel (frontend), Cloudflare Workers (backend)
- **Monitoring:** Sentry (errors), Datadog (performance)
- **CI/CD:** GitHub Actions
- **Testing:** Vitest, Playwright

### Oracles
- **Primary:** Pyth Network
- **Secondary:** Chainlink

---

## Budget & Resources

### Development Team
- **Smart Contract Engineers:** 2
- **Full-Stack Engineers:** 2
- **Frontend Engineer:** 1
- **Security Engineer:** 1
- **Product Manager:** 1
- **Designer:** 1 (part-time)

### Estimated Costs (6 Months)

**Development:**
- Team Salaries: $300K
- Smart Contract Audits: $100K
- Infrastructure: $15K
- **Total Development:** $415K

**Launch:**
- Marketing & Community: $50K
- Liquidity Incentives: $100K
- Bug Bounty: $50K
- **Total Launch:** $200K

**Operating (Monthly Post-Launch):**
- Infrastructure: $5K
- Monitoring & Tools: $3K
- Team: $50K
- **Monthly Operating:** $58K

**Total First Year Budget:** ~$1.4M

---

## Go-to-Market Strategy

### Pre-Launch (Month 1-2)
- Build waitlist (target: 1,000 signups)
- Content marketing (educational articles)
- Community building (Discord, Twitter)
- Partner with Stacks ecosystem projects
- Early access for select users

### Launch Month
- Announcement blog post
- Twitter/X campaign
- Stacks ecosystem promotion
- AMAs in community channels
- Press release (CoinDesk, Bitcoin Magazine)

### Post-Launch (Month 3-6)
- Liquidity mining program
- Referral bonuses
- Trading competition
- Partner integrations
- Case studies and user stories

---

## Open Questions & Decisions Needed

1. **Bridge Selection:** Should we use LayerZero exclusively or also support Wormhole as backup?
2. **Initial Collateral:** Should we launch with all 4 assets (BTC, ETH, SOL, STX) or start with fewer?
3. **Interest Rate Model:** Should we use a fixed curve or dynamic rates based on Aave/Compound?
4. **Liquidation Threshold:** Is 1.2 too conservative? Should we start at 1.1 or 1.15?
5. **Insurance Fund:** Should we allocate protocol revenue to an insurance fund from day 1?
6. **Governance Token:** Should we launch with a token or wait until post-launch?
7. **KYC Requirements:** Should we have any KYC for institutional partners?
8. **Stablecoin Expansion:** Should we support other stablecoins beyond USDCx (e.g., USDA)?

---

## References & Resources

### Documentation
- [USDCx on Stacks - Bridging Guide](https://docs.stacks.co/more-guides/bridging-usdcx)
- [Circle xReserve Protocol](https://www.circle.com/circle-account/resources/xreserve)
- [LayerZero Documentation](https://docs.layerzero.network/)
- [Stacks Clarity Documentation](https://docs.stacks.co/)

### Competitor Research
- [Radiant Capital](https://radiant.capital/) - Cross-chain lending
- [Aave V3](https://aave.com/) - Multi-chain lending
- [Compound V3](https://compound.finance/) - Lending protocol

### Market Research
- [DeFi Lending Platforms 2026](https://coinbureau.com/analysis/best-crypto-lending-platforms/)
- [Cross-Chain Bridges 2026](https://stablecoininsider.org/best-crypto-cross-chain-bridges-in-2026/)
- [Multi-Chain Collateral Trends](https://www.nasscom.in/communities/blockchain/top-features-include-when-building-defi-lending-and-borrowing-platform-2026)

### Technical Resources
- [stacks.js SDK](https://github.com/hirosystems/stacks.js)
- [Viem (Ethereum)](https://viem.sh/)
- [Pyth Network Price Feeds](https://docs.pyth.network/)

---

## Appendix

### Glossary

- **USDCx:** USDC-branded token issued on Stacks via Circle's xReserve protocol
- **LTV (Loan-to-Value):** Ratio of max borrow amount to collateral value
- **Health Factor:** Metric indicating position safety (collateral value × LTV / borrowed value)
- **Liquidation:** Process of selling collateral to repay debt when position is underwater
- **cToken:** Collateral token representing locked cross-chain assets on Stacks
- **sToken:** Supply token representing deposited USDCx
- **Cross-Chain:** Operations spanning multiple blockchain networks
- **Oracle:** Price feed providing real-time asset valuations
- **Domain ID:** Unique identifier for blockchain in cross-chain protocols (Stacks = 10003)

### Change Log

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | Jan 17, 2026 | Initial PRD creation | Claude + User |

---

## Next Steps

1. **Review this PRD** with stakeholders and gather feedback
2. **Prioritize features** based on the "Open Questions" section
3. **Create technical specifications** for smart contracts
4. **Begin Phase 1** - Smart Contract Development
5. **Set up project management** (Linear, Jira, or GitHub Projects)
6. **Establish security partnerships** with audit firms

---

**Document Status:** ✅ Ready for Review
**Last Updated:** January 17, 2026
**Next Review:** After stakeholder feedback
