import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useWalletConnection } from "@/hooks/wallet/useWalletConnection";
import { useLendingProtocol } from "@/hooks/blockchain/useLendingProtocol";
import { useCollateralManager } from "@/hooks/blockchain/useCollateralManager";
import { stacksService } from "@/blockchain/stacks/StacksService";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const Positions = () => {
  const { isConnected, connectStacks, getWallet } = useWalletConnection();
  const { poolStats, userPositions, repayMutation, refetchPositions } = useLendingProtocol();
  const {
    stxCollateral,
    withdrawSTX,
    isWithdrawingSTX,
    refetchSTXCollateral,
    calculateHealthFactor,
    getHealthStatus,
  } = useCollateralManager();

  const stacksWallet = getWallet('stacks');
  const stacksAddress = stacksWallet?.address;
  const stacksConnected = isConnected('stacks');

  // Modal states
  const [showRepayModal, setShowRepayModal] = useState(false);
  const [showWithdrawCollateralModal, setShowWithdrawCollateralModal] = useState(false);
  const [showWithdrawSupplyModal, setShowWithdrawSupplyModal] = useState(false);
  const [showAddCollateralModal, setShowAddCollateralModal] = useState(false);

  // Form states
  const [repayAmount, setRepayAmount] = useState("");
  const [withdrawCollateralAmount, setWithdrawCollateralAmount] = useState("");
  const [withdrawSupplyAmount, setWithdrawSupplyAmount] = useState("");
  const [addCollateralAmount, setAddCollateralAmount] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Balance states
  const [usdcxBalance, setUsdcxBalance] = useState<number>(0);
  const [stxBalance, setStxBalance] = useState<number>(0);

  // Fetch balances
  useEffect(() => {
    if (!stacksConnected || !stacksAddress) return;

    const fetchBalances = async () => {
      try {
        const [usdcx, stx] = await Promise.all([
          stacksService.getUSDCxBalance(stacksAddress),
          stacksService.getSTXBalance(stacksAddress),
        ]);
        setUsdcxBalance(usdcx);
        setStxBalance(stx);
      } catch (error) {
        console.error('Error fetching balances:', error);
      }
    };

    fetchBalances();
    const interval = setInterval(fetchBalances, 15000);
    return () => clearInterval(interval);
  }, [stacksConnected, stacksAddress]);

  // Get position data
  const borrowPosition = userPositions?.collateral?.[0];
  const supplyPosition = userPositions?.supply?.[0];

  const collateralAmount = borrowPosition ? parseFloat(borrowPosition.collateralAmount) : 0;
  const borrowedAmount = borrowPosition ? parseFloat(borrowPosition.borrowAmount) : 0;
  const suppliedAmount = supplyPosition ? parseFloat(supplyPosition.supplyAmount) : 0;
  const healthFactor = borrowPosition?.healthFactor || 0;
  const healthStatus = getHealthStatus(healthFactor);

  // Handle repay
  const handleRepay = async () => {
    if (!repayAmount || parseFloat(repayAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      setIsProcessing(true);
      const result = await repayMutation.mutateAsync({ amount: parseFloat(repayAmount) });

      if (result?.txHash) {
        toast.success(
          <div>
            <p className="font-semibold">Repay transaction submitted!</p>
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
      }
      setRepayAmount("");
      setShowRepayModal(false);
      refetchPositions();
    } catch (error) {
      console.error('Error repaying:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to repay');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle withdraw collateral
  const handleWithdrawCollateral = async () => {
    if (!withdrawCollateralAmount || parseFloat(withdrawCollateralAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    const amount = parseFloat(withdrawCollateralAmount);
    
    // Check if withdrawal would make position unhealthy
    if (borrowedAmount > 0) {
      const newCollateral = collateralAmount - amount;
      const newHealthFactor = calculateHealthFactor('STX', newCollateral, borrowedAmount);
      if (newHealthFactor < 1.5) {
        toast.error('Withdrawal would make your position unhealthy. Repay some debt first.');
        return;
      }
    }

    try {
      setIsProcessing(true);
      const result = await withdrawSTX(amount);

      if (result?.txHash) {
        toast.success(
          <div>
            <p className="font-semibold">Withdraw collateral transaction submitted!</p>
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
      }
      setWithdrawCollateralAmount("");
      setShowWithdrawCollateralModal(false);
      refetchSTXCollateral();
      refetchPositions();
    } catch (error) {
      console.error('Error withdrawing collateral:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to withdraw collateral');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle withdraw supply
  const handleWithdrawSupply = async () => {
    if (!withdrawSupplyAmount || parseFloat(withdrawSupplyAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      setIsProcessing(true);
      const result = await stacksService.withdrawSupply(stacksWallet!, parseFloat(withdrawSupplyAmount));

      if (result?.txHash) {
        toast.success(
          <div>
            <p className="font-semibold">Withdraw supply transaction submitted!</p>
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
      }
      setWithdrawSupplyAmount("");
      setShowWithdrawSupplyModal(false);
      refetchPositions();
    } catch (error) {
      console.error('Error withdrawing supply:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to withdraw supply');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle add collateral
  const handleAddCollateral = async () => {
    if (!addCollateralAmount || parseFloat(addCollateralAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      setIsProcessing(true);
      const result = await stacksService.depositSTXCollateral(stacksWallet!, parseFloat(addCollateralAmount));

      if (result?.txHash) {
        toast.success(
          <div>
            <p className="font-semibold">Add collateral transaction submitted!</p>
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
      }
      setAddCollateralAmount("");
      setShowAddCollateralModal(false);
      refetchSTXCollateral();
      refetchPositions();
    } catch (error) {
      console.error('Error adding collateral:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to add collateral');
    } finally {
      setIsProcessing(false);
    }
  };

  // Refresh data
  const handleRefresh = () => {
    refetchPositions();
    refetchSTXCollateral();
    toast.info('Refreshing positions...');
  };

  if (!stacksConnected) {
    return (
      <AppLayout>
        <div className="container mx-auto px-6 py-12 max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20"
          >
            <Wallet className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-2xl font-bold mb-2">Connect Your Wallet</h2>
            <p className="text-muted-foreground mb-6">
              Connect your Stacks wallet to view and manage your positions
            </p>
            <Button onClick={connectStacks} size="lg">
              <Wallet className="w-5 h-5 mr-2" />
              Connect Stacks Wallet
            </Button>
          </motion.div>
        </div>
      </AppLayout>
    );
  }

  const hasNoPositions = !borrowPosition && !supplyPosition && (!stxCollateral || stxCollateral.amount === 0);

  return (
    <AppLayout>
      <div className="container mx-auto px-6 py-12 max-w-6xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Your Positions</h1>
            <p className="text-muted-foreground text-lg">
              Manage your supply and borrow positions
            </p>
          </div>
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </motion.div>

        {hasNoPositions ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <Info className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-2xl font-bold mb-2">No Active Positions</h2>
            <p className="text-muted-foreground mb-6">
              You don't have any active supply or borrow positions yet.
            </p>
            <div className="flex gap-4 justify-center">
              <Button asChild>
                <a href="/app/supply">Supply USDCx</a>
              </Button>
              <Button variant="outline" asChild>
                <a href="/app/borrow">Borrow USDCx</a>
              </Button>
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Borrow Position Card */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="bg-card border-border h-full">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <TrendingDown className="w-5 h-5 text-orange-500" />
                    Borrow Position
                  </CardTitle>
                  {borrowedAmount > 0 && (
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                      healthStatus.status === 'safe' ? 'bg-green-500/20 text-green-400' :
                      healthStatus.status === 'warning' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      HF: {healthFactor.toFixed(2)}
                    </div>
                  )}
                </CardHeader>
                <CardContent className="space-y-6">
                  {borrowedAmount > 0 || collateralAmount > 0 ? (
                    <>
                      {/* Collateral Info */}
                      <div className="bg-secondary/30 p-4 rounded-lg space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Collateral (STX)</span>
                          <span className="font-bold">{collateralAmount.toLocaleString()} STX</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Collateral Value</span>
                          <span className="font-medium">${borrowPosition?.collateralValueUsd?.toLocaleString() || '0'}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Borrowed (USDCx)</span>
                          <span className="font-bold text-orange-400">{borrowedAmount.toLocaleString()} USDCx</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Borrow APR</span>
                          <span className="font-medium">{poolStats?.borrowApr?.toFixed(2) || '5.00'}%</span>
                        </div>
                      </div>

                      {/* Health Factor Warning */}
                      {healthFactor > 0 && healthFactor < 1.5 && (
                        <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                          <div className="text-sm text-red-400">
                            <p className="font-semibold">Low Health Factor</p>
                            <p>Your position is at risk. Consider repaying debt or adding collateral.</p>
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          variant="outline"
                          onClick={() => setShowAddCollateralModal(true)}
                          className="w-full"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add Collateral
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setShowWithdrawCollateralModal(true)}
                          disabled={collateralAmount === 0}
                          className="w-full"
                        >
                          <ArrowDownLeft className="w-4 h-4 mr-2" />
                          Withdraw
                        </Button>
                        <Button
                          onClick={() => setShowRepayModal(true)}
                          disabled={borrowedAmount === 0}
                          className="w-full col-span-2"
                        >
                          <ArrowUpRight className="w-4 h-4 mr-2" />
                          Repay Debt
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground mb-4">No active borrow position</p>
                      <Button asChild>
                        <a href="/app/borrow">Borrow USDCx</a>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Supply Position Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="bg-card border-border h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-500" />
                    Supply Position
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {suppliedAmount > 0 ? (
                    <>
                      {/* Supply Info */}
                      <div className="bg-secondary/30 p-4 rounded-lg space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Supplied (USDCx)</span>
                          <span className="font-bold text-green-400">{suppliedAmount.toLocaleString()} USDCx</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Supply Value</span>
                          <span className="font-medium">${supplyPosition?.supplyValueUsd?.toLocaleString() || '0'}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Current APY</span>
                          <span className="font-bold text-green-400">{poolStats?.supplyApy?.toFixed(2) || '3.50'}%</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Earnings (est.)</span>
                          <span className="font-medium text-green-400">
                            +${((suppliedAmount * (poolStats?.supplyApy || 3.5) / 100) / 365).toFixed(4)}/day
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="grid grid-cols-2 gap-3">
                        <Button asChild variant="outline" className="w-full">
                          <a href="/app/supply">
                            <Plus className="w-4 h-4 mr-2" />
                            Supply More
                          </a>
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setShowWithdrawSupplyModal(true)}
                          className="w-full"
                        >
                          <ArrowDownLeft className="w-4 h-4 mr-2" />
                          Withdraw
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground mb-4">No active supply position</p>
                      <Button asChild>
                        <a href="/app/supply">Supply USDCx</a>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Wallet Balances Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="lg:col-span-2"
            >
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet className="w-5 h-5" />
                    Wallet Balances
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-secondary/30 p-4 rounded-lg">
                      <div className="text-sm text-muted-foreground mb-1">STX Balance</div>
                      <div className="text-xl font-bold">{stxBalance.toLocaleString()} STX</div>
                    </div>
                    <div className="bg-secondary/30 p-4 rounded-lg">
                      <div className="text-sm text-muted-foreground mb-1">USDCx Balance</div>
                      <div className="text-xl font-bold">{usdcxBalance.toLocaleString()} USDCx</div>
                    </div>
                    <div className="bg-secondary/30 p-4 rounded-lg">
                      <div className="text-sm text-muted-foreground mb-1">Total Supplied</div>
                      <div className="text-xl font-bold text-green-400">${userPositions?.totalSupplied?.toLocaleString() || '0'}</div>
                    </div>
                    <div className="bg-secondary/30 p-4 rounded-lg">
                      <div className="text-sm text-muted-foreground mb-1">Total Borrowed</div>
                      <div className="text-xl font-bold text-orange-400">${userPositions?.totalBorrowed?.toLocaleString() || '0'}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        )}

        {/* Repay Modal */}
        <Dialog open={showRepayModal} onOpenChange={setShowRepayModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Repay USDCx Debt</DialogTitle>
              <DialogDescription>
                Enter the amount of USDCx you want to repay. You can repay partially or fully.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Amount to Repay</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={repayAmount}
                    onChange={(e) => setRepayAmount(e.target.value)}
                    className="pr-20"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    USDCx
                  </span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Outstanding: {borrowedAmount.toLocaleString()} USDCx</span>
                  <button
                    type="button"
                    onClick={() => setRepayAmount(borrowedAmount.toString())}
                    className="text-primary hover:underline"
                  >
                    Max
                  </button>
                </div>
              </div>
              <div className="text-sm text-muted-foreground">
                Wallet Balance: {usdcxBalance.toLocaleString()} USDCx
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowRepayModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleRepay} disabled={isProcessing}>
                {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Repay
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Withdraw Collateral Modal */}
        <Dialog open={showWithdrawCollateralModal} onOpenChange={setShowWithdrawCollateralModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Withdraw Collateral</DialogTitle>
              <DialogDescription>
                Withdraw STX collateral. Your health factor must remain above 1.5 after withdrawal.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Amount to Withdraw</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={withdrawCollateralAmount}
                    onChange={(e) => setWithdrawCollateralAmount(e.target.value)}
                    className="pr-16"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    STX
                  </span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Deposited: {collateralAmount.toLocaleString()} STX</span>
                  <button
                    type="button"
                    onClick={() => {
                      // Calculate max withdrawable (leaving enough for health factor > 1.5)
                      if (borrowedAmount === 0) {
                        setWithdrawCollateralAmount(collateralAmount.toString());
                      } else {
                        // This is a simplified calculation
                        const maxWithdraw = Math.max(0, collateralAmount * 0.5);
                        setWithdrawCollateralAmount(maxWithdraw.toString());
                      }
                    }}
                    className="text-primary hover:underline"
                  >
                    Max Safe
                  </button>
                </div>
              </div>
              {borrowedAmount > 0 && (
                <div className="flex items-start gap-2 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
                  <span className="text-sm text-yellow-400">
                    You have outstanding debt. Withdrawal is limited to maintain a healthy position.
                  </span>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowWithdrawCollateralModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleWithdrawCollateral} disabled={isProcessing}>
                {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Withdraw
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Withdraw Supply Modal */}
        <Dialog open={showWithdrawSupplyModal} onOpenChange={setShowWithdrawSupplyModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Withdraw Supply</DialogTitle>
              <DialogDescription>
                Withdraw your supplied USDCx along with earned interest.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Amount to Withdraw</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={withdrawSupplyAmount}
                    onChange={(e) => setWithdrawSupplyAmount(e.target.value)}
                    className="pr-20"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    USDCx
                  </span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Supplied: {suppliedAmount.toLocaleString()} USDCx</span>
                  <button
                    type="button"
                    onClick={() => setWithdrawSupplyAmount(suppliedAmount.toString())}
                    className="text-primary hover:underline"
                  >
                    Max
                  </button>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowWithdrawSupplyModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleWithdrawSupply} disabled={isProcessing}>
                {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Withdraw
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Collateral Modal */}
        <Dialog open={showAddCollateralModal} onOpenChange={setShowAddCollateralModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Collateral</DialogTitle>
              <DialogDescription>
                Add more STX collateral to improve your health factor.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Amount to Add</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={addCollateralAmount}
                    onChange={(e) => setAddCollateralAmount(e.target.value)}
                    className="pr-16"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    STX
                  </span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Wallet Balance: {stxBalance.toLocaleString()} STX</span>
                  <button
                    type="button"
                    onClick={() => setAddCollateralAmount(Math.floor(stxBalance).toString())}
                    className="text-primary hover:underline"
                  >
                    Max
                  </button>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddCollateralModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddCollateral} disabled={isProcessing}>
                {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Add Collateral
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
};

export default Positions;
