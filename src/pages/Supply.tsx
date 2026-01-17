import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight, Info, Wallet, TrendingUp } from "lucide-react";
import { useState } from "react";

const Supply = () => {
  const [supplyAmount, setSupplyAmount] = useState("");
  const supplyValue = parseFloat(supplyAmount || "0");
  const estimatedAPY = 3.5;
  const yearlyEarnings = supplyValue * (estimatedAPY / 100);

  return (
    <AppLayout>
      <div className="container mx-auto px-6 py-12 max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Supply USDCx</h1>
          <p className="text-muted-foreground text-lg">
            Supply USDCx liquidity and earn yield from borrowers
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Supply Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2"
          >
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Supply Liquidity</CardTitle>
              </CardHeader>
              <CardContent className="space-y-8">
                {/* USDCx Info */}
                <div className="bg-secondary/30 border border-border p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center text-2xl">
                      $
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-1">USDCx on Stacks</h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        USDCx is a 1:1 USDC-backed stablecoin issued through Circle xReserve. Supply it to earn yield from borrowers.
                      </p>
                      <div className="flex gap-6">
                        <div>
                          <div className="text-sm text-muted-foreground">Current APY</div>
                          <div className="text-xl font-bold text-primary">{estimatedAPY}%</div>
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground">Total Supplied</div>
                          <div className="text-xl font-bold">$0.00</div>
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground">Utilization</div>
                          <div className="text-xl font-bold">0%</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Amount Input */}
                <div className="space-y-4">
                  <Label className="text-lg font-semibold">Amount to Supply</Label>
                  
                  <div className="space-y-2">
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={supplyAmount}
                        onChange={(e) => setSupplyAmount(e.target.value)}
                        className="text-2xl h-16 pr-24 bg-secondary/30 border-border"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">
                        USDCx
                      </span>
                    </div>
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>≈ ${supplyValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                      <button className="text-primary hover:underline">Max: 0.00 USDCx</button>
                    </div>
                  </div>
                </div>

                {/* Earnings Projection */}
                {supplyValue > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="bg-primary/10 border border-primary/30 p-6"
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp className="w-5 h-5 text-primary" />
                      <h4 className="font-bold">Projected Earnings</h4>
                    </div>
                    <div className="grid grid-cols-3 gap-6">
                      <div>
                        <div className="text-sm text-muted-foreground">Daily</div>
                        <div className="text-lg font-bold">${(yearlyEarnings / 365).toFixed(4)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Monthly</div>
                        <div className="text-lg font-bold">${(yearlyEarnings / 12).toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Yearly</div>
                        <div className="text-lg font-bold text-primary">${yearlyEarnings.toFixed(2)}</div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Submit Button */}
                <Button className="w-full h-14 text-lg" disabled={!supplyAmount}>
                  <Wallet className="w-5 h-5 mr-2" />
                  Connect Wallet to Supply
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Info Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            {/* How It Works */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Info className="w-5 h-5 text-primary" />
                  How It Works
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { step: 1, text: "Supply USDCx to the lending pool" },
                  { step: 2, text: "Earn interest from borrowers" },
                  { step: 3, text: "Withdraw anytime with earned yield" },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-primary/20 text-primary flex items-center justify-center text-sm font-bold shrink-0">
                      {item.step}
                    </div>
                    <span className="text-sm text-muted-foreground">{item.text}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Stats */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Pool Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Total Liquidity</span>
                  <span className="font-medium">$0.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Total Borrowed</span>
                  <span className="font-medium">$0.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Utilization Rate</span>
                  <span className="font-medium">0%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Suppliers</span>
                  <span className="font-medium">0</span>
                </div>
              </CardContent>
            </Card>

            {/* Flow */}
            <Card className="bg-card border-border">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="text-center">
                    <div className="font-bold text-foreground">You</div>
                    <div>Supplier</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-primary" />
                  <div className="text-center">
                    <div className="font-bold text-foreground">Pool</div>
                    <div>Liquidity</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-primary" />
                  <div className="text-center">
                    <div className="font-bold text-foreground">Yield</div>
                    <div>Earnings</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Supply;
