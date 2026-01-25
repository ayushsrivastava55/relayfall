import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { AlertTriangle, ArrowRight, Info, Wallet, ChevronDown, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useWalletConnection } from "@/hooks/wallet/useWalletConnection";
import { useLendingProtocol } from "@/hooks/blockchain/useLendingProtocol";
import { stacksService } from "@/blockchain/stacks/StacksService";
import { toast } from "sonner";
import type { CollateralAsset } from "@/types";

const Borrow = () => {
  const { isConnected, connectStacks, connectEthereum, connectSolana, getWalletAddress, getWallet } = useWalletConnection();
  const {
    collateralAssets,
    calculateMaxBorrow,
    calculateCollateralValue,
    calculateHealthFactor,
    borrowMutation,
  } = useLendingProtocol();

  const [selectedAsset, setSelectedAsset] = useState<CollateralAsset>(collateralAssets[0]);
  const [collateralAmount, setCollateralAmount] = useState("");
  const [borrowAmount, setBorrowAmount] = useState("");
  const [showAssetDropdown, setShowAssetDropdown] = useState(false);
  const [isConnectingCollateralChain, setIsConnectingCollateralChain] = useState(false);
  const [collateralBalance, setCollateralBalance] = useState<number | null>(null);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);

  // Update selected asset when prices change
  useEffect(() => {
    const updatedAsset = collateralAssets.find(a => a.symbol === selectedAsset.symbol);
    if (updatedAsset) {
      setSelectedAsset(updatedAsset);
    }
  }, [collateralAssets, selectedAsset.symbol]);

  // Fetch collateral balance when asset or wallet changes
  useEffect(() => {
    const fetchBalance = async () => {
      const chain = selectedAsset.chain === 'bitcoin' ? 'stacks' : selectedAsset.chain;
      if (!isConnected(chain)) {
        setCollateralBalance(null);
        return;
      }

      setIsLoadingBalance(true);
      try {
        const wallet = getWallet(chain);
        if (!wallet || !wallet.address) {
          setCollateralBalance(null);
          return;
        }

        // Fetch balance based on asset type
        if (selectedAsset.symbol === 'STX') {
          const balance = await stacksService.getSTXBalance(wallet.address);
          setCollateralBalance(balance);
        } else {
          // For other assets, we'd need to fetch from their respective chains
          // For now, show null (would need ETH/SOL service integration)
          setCollateralBalance(null);
        }
      } catch (error) {
        console.error('Error fetching collateral balance:', error);
        setCollateralBalance(null);
      } finally {
        setIsLoadingBalance(false);
      }
    };

    fetchBalance();
  }, [selectedAsset.symbol, selectedAsset.chain, isConnected, getWallet]);

  const collateralValue = parseFloat(collateralAmount || "0") * selectedAsset.price;
  const maxBorrow = calculateMaxBorrow(selectedAsset.symbol, parseFloat(collateralAmount || "0"));
  const borrowValue = parseFloat(borrowAmount || "0");
  const healthFactor = calculateHealthFactor(
    selectedAsset.symbol,
    parseFloat(collateralAmount || "0"),
    borrowValue
  );
  const utilizationPercent = maxBorrow > 0 ? (borrowValue / maxBorrow) * 100 : 0;

  /**
   * Connect collateral chain wallet
   */
  const handleConnectCollateralWallet = async () => {
    try {
      setIsConnectingCollateralChain(true);

      switch (selectedAsset.chain) {
        case 'stacks':
        case 'bitcoin':
          await connectStacks();
          break;
        case 'ethereum':
          await connectEthereum();
          break;
        case 'solana':
          await connectSolana();
          break;
      }

      toast.success(`Connected ${selectedAsset.chain} wallet successfully`);
    } catch (error) {
      console.error('Error connecting collateral wallet:', error);
      toast.error('Failed to connect wallet. Please try again.');
    } finally {
      setIsConnectingCollateralChain(false);
    }
  };

  /**
   * Execute borrow transaction
   */
  const handleBorrow = async () => {
    // Validate Stacks wallet connection (required for receiving USDCx)
    if (!isConnected('stacks')) {
      toast.error('Please connect your Stacks wallet to receive USDCx');
      return;
    }

    // Validate collateral chain connection
    if (!isConnected(selectedAsset.chain)) {
      toast.error(`Please connect your ${selectedAsset.chain} wallet to deposit collateral`);
      return;
    }

    // Validate amounts
    if (!collateralAmount || !borrowAmount) {
      toast.error('Please enter both collateral and borrow amounts');
      return;
    }

    const collateralNumeric = parseFloat(collateralAmount);
    if (!Number.isInteger(collateralNumeric)) {
      toast.error('Collateral amount must be a whole number in this MVP');
      return;
    }

    // Validate health factor
    if (healthFactor < 1.5) {
      toast.error('Health factor too low. Please reduce borrow amount or increase collateral.');
      return;
    }

    try {
      toast.info('Initiating borrow transaction...');

      const result = await borrowMutation.mutateAsync({
        collateralAsset: selectedAsset,
        collateralAmount: parseFloat(collateralAmount),
        borrowAmount: parseFloat(borrowAmount),
      });

      if (result?.txHash) {
        toast.success(
          <div>
            <p className="font-semibold">Borrow transaction submitted!</p>
            <a
              href={`https://explorer.hiro.so/txid/${result.txHash}?chain=testnet`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline text-sm"
            >
              View on Explorer →
            </a>
          </div>,
          { duration: 10000 }
        );
      } else {
        toast.success('Borrow transaction submitted successfully!');
      }
      setCollateralAmount("");
      setBorrowAmount("");
    } catch (error) {
      console.error('Error borrowing:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to execute borrow transaction');
    }
  };

  /**
   * Set max safe borrow amount (50% of max for safety buffer)
   */
  const setMaxSafeBorrow = () => {
    const safeBorrow = maxBorrow * 0.5;
    setBorrowAmount(safeBorrow.toFixed(2));
  };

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
                          <div className="text-sm text-muted-foreground">Price</div>
                          <div className="font-bold">${selectedAsset.price.toLocaleString()}</div>
                        </div>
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
                        className="absolute z-10 w-full mt-2 bg-card border border-border shadow-lg max-h-96 overflow-y-auto"
                      >
                        {collateralAssets.map((asset) => (
                          <button
                            key={asset.symbol}
                            onClick={() => {
                              setSelectedAsset(asset);
                              setShowAssetDropdown(false);
                              setCollateralAmount("");
                              setBorrowAmount("");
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

                  {/* Wallet Connection Status for Collateral Chain */}
                  {!isConnected(selectedAsset.chain) && selectedAsset.chain !== 'stacks' && (
                    <div className="flex items-center gap-2 p-3 bg-yellow-500/10 border border-yellow-500/30 text-sm">
                      <Info className="w-4 h-4 text-yellow-500" />
                      <span className="text-yellow-400">
                        Connect your {selectedAsset.chain} wallet to deposit {selectedAsset.symbol}
                      </span>
                    </div>
                  )}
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
                        min={selectedAsset.minCollateral}
                        max={selectedAsset.maxCollateral}
                        step="1"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">
                        {selectedAsset.symbol}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>≈ ${collateralValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (collateralBalance !== null && collateralBalance > 0) {
                            setCollateralAmount(Math.floor(collateralBalance).toString());
                          }
                        }}
                        className="text-primary hover:underline"
                      >
                        Balance: {isConnected(selectedAsset.chain === 'bitcoin' ? 'stacks' : selectedAsset.chain)
                          ? isLoadingBalance
                            ? 'Loading...'
                            : collateralBalance !== null
                              ? `${collateralBalance.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${selectedAsset.symbol}`
                              : 'N/A'
                          : 'Connect wallet'
                        }
                      </button>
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
                        min="10"
                        step="0.01"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">
                        USDCx
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Max borrowable</span>
                        <button
                          onClick={setMaxSafeBorrow}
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
                {!isConnected('stacks') ? (
                  <Button
                    className="w-full h-14 text-lg"
                    onClick={connectStacks}
                  >
                    <Wallet className="w-5 h-5 mr-2" />
                    Connect Stacks Wallet
                  </Button>
                ) : !isConnected(selectedAsset.chain) && selectedAsset.chain !== 'stacks' ? (
                  <Button
                    className="w-full h-14 text-lg"
                    onClick={handleConnectCollateralWallet}
                    disabled={isConnectingCollateralChain}
                  >
                    {isConnectingCollateralChain ? (
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    ) : (
                      <Wallet className="w-5 h-5 mr-2" />
                    )}
                    Connect {selectedAsset.chain} Wallet
                  </Button>
                ) : (
                  <Button
                    className="w-full h-14 text-lg"
                    onClick={handleBorrow}
                    disabled={!collateralAmount || !borrowAmount || borrowMutation.isPending}
                  >
                    {borrowMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Wallet className="w-5 h-5 mr-2" />
                        Borrow USDCx
                      </>
                    )}
                  </Button>
                )}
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
                      <div className="font-bold text-foreground">RelayFall</div>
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
