import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { AlertTriangle, ArrowRight, Info, Wallet, ChevronDown } from "lucide-react";
import { useState } from "react";

const collateralAssets = [
  { symbol: "BTC", name: "Bitcoin", chain: "Bitcoin", ltv: 75, price: 97500, icon: "₿" },
  { symbol: "ETH", name: "Ethereum", chain: "Ethereum", ltv: 80, price: 3200, icon: "Ξ" },
  { symbol: "SOL", name: "Solana", chain: "Solana", ltv: 70, price: 185, icon: "◎" },
  { symbol: "STX", name: "Stacks", chain: "Stacks", ltv: 65, price: 1.85, icon: "Ⓢ" },
];

const Borrow = () => {
  const [selectedAsset, setSelectedAsset] = useState(collateralAssets[0]);
  const [collateralAmount, setCollateralAmount] = useState("");
  const [borrowAmount, setBorrowAmount] = useState("");
  const [showAssetDropdown, setShowAssetDropdown] = useState(false);

  const collateralValue = parseFloat(collateralAmount || "0") * selectedAsset.price;
  const maxBorrow = collateralValue * (selectedAsset.ltv / 100);
  const borrowValue = parseFloat(borrowAmount || "0");
  const healthFactor = borrowValue > 0 ? (collateralValue * selectedAsset.ltv / 100) / borrowValue : 0;
  const utilizationPercent = maxBorrow > 0 ? (borrowValue / maxBorrow) * 100 : 0;

  return (
    <AppLayout>
      <div className="container mx-auto px-6 py-12 max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Borrow USDCx</h1>
          <p className="text-muted-foreground text-lg">
            Deposit cross-chain collateral to borrow USDCx stablecoins
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Borrow Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2"
          >
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Create Borrow Position</CardTitle>
              </CardHeader>
              <CardContent className="space-y-8">
                {/* Step 1: Select Collateral */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">1</div>
                    <Label className="text-lg font-semibold">Select Collateral Asset</Label>
                  </div>
                  
                  <div className="relative">
                    <button
                      onClick={() => setShowAssetDropdown(!showAssetDropdown)}
                      className="w-full flex items-center justify-between p-4 bg-secondary/50 border border-border hover:border-primary/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <span className="text-2xl">{selectedAsset.icon}</span>
                        <div className="text-left">
                          <div className="font-bold">{selectedAsset.symbol}</div>
                          <div className="text-sm text-muted-foreground">{selectedAsset.chain}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">LTV</div>
                          <div className="font-bold text-primary">{selectedAsset.ltv}%</div>
                        </div>
                        <ChevronDown className="w-5 h-5 text-muted-foreground" />
                      </div>
                    </button>

                    {showAssetDropdown && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute z-10 w-full mt-2 bg-card border border-border shadow-lg"
                      >
                        {collateralAssets.map((asset) => (
                          <button
                            key={asset.symbol}
                            onClick={() => {
                              setSelectedAsset(asset);
                              setShowAssetDropdown(false);
                            }}
                            className={`w-full flex items-center justify-between p-4 hover:bg-secondary/50 transition-colors ${
                              selectedAsset.symbol === asset.symbol ? "bg-secondary/30" : ""
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              <span className="text-2xl">{asset.icon}</span>
                              <div className="text-left">
                                <div className="font-bold">{asset.symbol}</div>
                                <div className="text-sm text-muted-foreground">{asset.chain}</div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-primary">{asset.ltv}% LTV</div>
                              <div className="text-sm text-muted-foreground">${asset.price.toLocaleString()}</div>
                            </div>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Step 2: Enter Collateral Amount */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">2</div>
                    <Label className="text-lg font-semibold">Collateral Amount</Label>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={collateralAmount}
                        onChange={(e) => setCollateralAmount(e.target.value)}
                        className="text-2xl h-16 pr-20 bg-secondary/30 border-border"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">
                        {selectedAsset.symbol}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>≈ ${collateralValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                      <span>Balance: 0.00 {selectedAsset.symbol}</span>
                    </div>
                  </div>
                </div>

                {/* Step 3: Borrow Amount */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">3</div>
                    <Label className="text-lg font-semibold">Borrow Amount (USDCx)</Label>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="relative">
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={borrowAmount}
                        onChange={(e) => setBorrowAmount(e.target.value)}
                        className="text-2xl h-16 pr-24 bg-secondary/30 border-border"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">
                        USDCx
                      </span>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Max borrowable</span>
                        <button 
                          onClick={() => setBorrowAmount(maxBorrow.toFixed(2))}
                          className="text-primary hover:underline"
                        >
                          ${maxBorrow.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </button>
                      </div>
                      <Slider
                        value={[utilizationPercent]}
                        onValueChange={([val]) => setBorrowAmount((maxBorrow * val / 100).toFixed(2))}
                        max={100}
                        step={1}
                        className="py-2"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Safe</span>
                        <span>Risky</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <Button className="w-full h-14 text-lg" disabled={!collateralAmount || !borrowAmount}>
                  <Wallet className="w-5 h-5 mr-2" />
                  Connect Wallet to Borrow
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Position Summary */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-card border-border sticky top-24">
              <CardHeader>
                <CardTitle className="text-lg">Position Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Health Factor */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      Health Factor
                      <Info className="w-3 h-3" />
                    </span>
                    <span className={`font-bold ${
                      healthFactor === 0 ? "text-muted-foreground" :
                      healthFactor >= 2 ? "text-green-500" :
                      healthFactor >= 1.5 ? "text-yellow-500" : "text-red-500"
                    }`}>
                      {healthFactor === 0 ? "—" : healthFactor.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-2 bg-secondary overflow-hidden">
                    <div 
                      className={`h-full transition-all ${
                        healthFactor >= 2 ? "bg-green-500" :
                        healthFactor >= 1.5 ? "bg-yellow-500" : "bg-red-500"
                      }`}
                      style={{ width: `${Math.min(healthFactor * 33, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Summary Details */}
                <div className="space-y-3 pt-4 border-t border-border">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Collateral</span>
                    <span className="font-medium">{collateralAmount || "0"} {selectedAsset.symbol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Collateral Value</span>
                    <span className="font-medium">${collateralValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Borrow Amount</span>
                    <span className="font-medium">{borrowAmount || "0"} USDCx</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">LTV</span>
                    <span className="font-medium">{selectedAsset.ltv}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Borrow APR</span>
                    <span className="font-medium text-primary">5.00%</span>
                  </div>
                </div>

                {/* Warning */}
                {healthFactor > 0 && healthFactor < 1.5 && (
                  <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/30 text-sm">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <span className="text-red-400">
                      Low health factor. Your position may be liquidated if the collateral value drops.
                    </span>
                  </div>
                )}

                {/* Flow indicator */}
                <div className="pt-4 border-t border-border">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="text-center">
                      <div className="font-bold text-foreground">{selectedAsset.symbol}</div>
                      <div>{selectedAsset.chain}</div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-primary" />
                    <div className="text-center">
                      <div className="font-bold text-foreground">StackLend</div>
                      <div>Protocol</div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-primary" />
                    <div className="text-center">
                      <div className="font-bold text-foreground">USDCx</div>
                      <div>Stacks</div>
                    </div>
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

export default Borrow;
