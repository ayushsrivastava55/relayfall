import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowDownToLine, ArrowUpFromLine, TrendingUp, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { useLendingProtocol } from "@/hooks/blockchain/useLendingProtocol";

const Markets = () => {
  const { poolStats, collateralAssets } = useLendingProtocol();
  const totalLiquidity = poolStats?.totalLiquidity ?? 0;
  const totalBorrowed = poolStats?.totalBorrowed ?? 0;
  const utilization = poolStats?.utilizationRate ?? 0;
  const supplyApy = poolStats?.supplyApy ?? 0;
  return (
    <AppLayout>
      <div className="container mx-auto px-6 py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Markets</h1>
          <p className="text-muted-foreground text-lg">
            View all supported collateral assets and lending markets
          </p>
        </motion.div>

        {/* USDCx Supply Market */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <ArrowUpFromLine className="w-5 h-5 text-primary" />
            Supply Market
          </h2>
          
          <Card className="bg-card border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-secondary/30">
                  <tr>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Asset</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground">Total Supplied</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground">Supply APY</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground">Utilization</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-border hover:bg-secondary/20 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center text-lg font-bold">
                          $
                        </div>
                        <div>
                          <div className="font-bold">USDCx</div>
                          <div className="text-sm text-muted-foreground">Stacks</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="font-bold">${totalLiquidity.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="font-bold text-primary">{supplyApy.toFixed(2)}%</div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="font-medium">{utilization.toFixed(0)}%</div>
                    </td>
                    <td className="p-4 text-right">
                      <Link to="/app/supply">
                        <Button size="sm">Supply</Button>
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>

        {/* Collateral Markets */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <ArrowDownToLine className="w-5 h-5 text-primary" />
            Collateral Markets
          </h2>
          
          <Card className="bg-card border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-secondary/30">
                  <tr>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Asset</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground">Price</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground">
                      <span className="flex items-center justify-end gap-1">
                        LTV
                        <Info className="w-3 h-3" />
                      </span>
                    </th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground">Total Deposited</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground">Chain</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground"></th>
                  </tr>
                </thead>
                <tbody>
                  {collateralAssets.map((market, index) => (
                    <motion.tr
                      key={market.symbol}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + index * 0.05 }}
                      className="border-t border-border hover:bg-secondary/20 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center text-lg">
                            {market.icon}
                          </div>
                          <div>
                            <div className="font-bold">{market.symbol}</div>
                            <div className="text-sm text-muted-foreground">{market.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="font-bold">${market.price.toLocaleString()}</div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="font-bold text-primary">{market.ltv}%</div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="font-medium">$0.00</div>
                      </td>
                      <td className="p-4 text-right">
                        <span className="px-2 py-1 bg-secondary text-sm">{market.chain}</span>
                      </td>
                      <td className="p-4 text-right">
                        <Link to="/app/borrow">
                          <Button size="sm" variant="outline">Use as Collateral</Button>
                        </Link>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>

        {/* Protocol Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-6"
        >
          {[
            { label: "Total Value Locked", value: `$${totalLiquidity.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, icon: TrendingUp },
            { label: "Total Borrowed", value: `$${totalBorrowed.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, icon: ArrowDownToLine },
            { label: "Total Suppliers", value: "0", icon: ArrowUpFromLine },
            { label: "Supported Chains", value: "4", icon: Info },
          ].map((stat) => (
            <Card key={stat.label} className="bg-card border-border">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <stat.icon className="w-5 h-5 text-primary" />
                  <span className="text-sm text-muted-foreground">{stat.label}</span>
                </div>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default Markets;
