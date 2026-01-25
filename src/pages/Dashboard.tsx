import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowDownToLine, ArrowUpFromLine, TrendingUp, Shield, Wallet, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { useLendingProtocol } from "@/hooks/blockchain/useLendingProtocol";
import { useWalletConnection } from "@/hooks/wallet/useWalletConnection";

const Dashboard = () => {
  const { poolStats, userPositions } = useLendingProtocol();
  const { isConnected, connectStacks } = useWalletConnection();

  const totalValueLocked = poolStats?.totalLiquidity ?? 0;
  const userSupply = userPositions?.totalSupplied ?? 0;
  const userBorrow = userPositions?.totalBorrowed ?? 0;
  const netApy = userPositions?.netApy ?? 0;
  const supplyApy = poolStats?.supplyApy ?? 0;
  const borrowApr = poolStats?.borrowApr ?? 0;
  return (
    <AppLayout>
      <div className="container mx-auto px-6 py-12">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Welcome to RelayFall</h1>
          <p className="text-muted-foreground text-lg">
            Borrow USDCx on Stacks using cross-chain collateral
          </p>
        </motion.div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {[
            { label: "Total Value Locked", value: `$${totalValueLocked.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, icon: Shield, change: "+0%" },
            { label: "Your Supply", value: `$${userSupply.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, icon: ArrowUpFromLine, change: "+0%" },
            { label: "Your Borrow", value: `$${userBorrow.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, icon: ArrowDownToLine, change: "0%" },
            { label: "Net APY", value: `${netApy.toFixed(2)}%`, icon: TrendingUp, change: "" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * index }}
            >
              <Card className="bg-card border-border hover:border-primary/30 transition-colors">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.label}
                  </CardTitle>
                  <stat.icon className="w-4 h-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  {stat.change && (
                    <p className="text-xs text-muted-foreground mt-1">{stat.change} from last week</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Supply Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="bg-card border-border h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                    <ArrowUpFromLine className="w-5 h-5 text-primary" />
                  </div>
                  Supply Liquidity
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Supply USDCx to earn yield from borrowers. Your supplied assets help power the protocol's liquidity.
                </p>
                <div className="bg-secondary/50 p-4 border border-border">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-muted-foreground">Current Supply APY</span>
                    <span className="text-lg font-bold text-primary">{supplyApy.toFixed(2)}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Total Supplied</span>
                    <span className="text-lg font-bold">${totalValueLocked.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                </div>
                <Link to="/app/supply">
                  <Button className="w-full">
                    Supply USDCx
                    <ArrowUpFromLine className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          {/* Borrow Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="bg-card border-border h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                    <ArrowDownToLine className="w-5 h-5 text-primary" />
                  </div>
                  Borrow USDCx
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  Deposit cross-chain collateral (BTC, ETH, SOL) and borrow USDCx stablecoins instantly.
                </p>
                <div className="bg-secondary/50 p-4 border border-border">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-muted-foreground">Current Borrow APR</span>
                    <span className="text-lg font-bold text-primary">{borrowApr.toFixed(2)}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Available to Borrow</span>
                    <span className="text-lg font-bold">${Math.max(totalValueLocked - (poolStats?.totalBorrowed ?? 0), 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                </div>
                <Link to="/app/borrow">
                  <Button className="w-full">
                    Borrow USDCx
                    <ArrowDownToLine className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Your Positions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Your Positions</CardTitle>
            </CardHeader>
            <CardContent>
              {!isConnected('stacks') ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Wallet className="w-16 h-16 text-muted-foreground/30 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Connect Your Wallet</h3>
                  <p className="text-muted-foreground mb-6 max-w-md">
                    Connect your Stacks wallet to view and manage your lending positions
                  </p>
                  <Button variant="outline" onClick={connectStacks}>
                    <Wallet className="w-4 h-4 mr-2" />
                    Connect Wallet
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Supply Position</span>
                    <span className="text-sm font-medium">${userSupply.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Borrow Position</span>
                    <span className="text-sm font-medium">${userBorrow.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Net APY</span>
                    <span className="text-sm font-medium">{netApy.toFixed(2)}%</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Learn More */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {[
            { title: "What is USDCx?", desc: "Learn about Circle's USDC-backed stablecoin on Stacks", link: "#" },
            { title: "How Borrowing Works", desc: "Understand collateral, LTV ratios, and liquidation", link: "#" },
            { title: "Cross-Chain Collateral", desc: "Use BTC, ETH, SOL as collateral via bridging", link: "#" },
          ].map((item, index) => (
            <a
              key={item.title}
              href={item.link}
              className="bg-secondary/30 border border-border p-6 hover:border-primary/30 transition-colors group"
            >
              <h4 className="font-bold mb-2 group-hover:text-primary transition-colors flex items-center gap-2">
                {item.title}
                <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h4>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </a>
          ))}
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
