import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Loader2,
  RefreshCw,
  Trash2,
  Wallet,
  XCircle,
} from "lucide-react";
import { useWalletConnection } from "@/hooks/wallet/useWalletConnection";
import { useTransactionHistory } from "@/hooks/useTransactionHistory";
import { formatDistanceToNow } from "date-fns";

const TransactionHistory = () => {
  const { isConnected, connectStacks } = useWalletConnection();
  const stacksConnected = isConnected('stacks');
  const {
    transactions,
    pendingCount,
    clearHistory,
    refreshAllPending,
    isLoading,
  } = useTransactionHistory();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'pending':
      default:
        return <Clock className="w-5 h-5 text-yellow-500 animate-pulse" />;
    }
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      supply_collateral: 'Supply USDCx',
      deposit_collateral: 'Deposit Collateral',
      borrow_usdcx: 'Borrow USDCx',
      repay_debt: 'Repay Debt',
      withdraw_collateral: 'Withdraw Collateral',
      withdraw_supply: 'Withdraw Supply',
      liquidate_position: 'Liquidation',
    };
    return labels[type] || type;
  };

  const getExplorerUrl = (txHash: string) => {
    return `https://explorer.hiro.so/txid/${txHash}?chain=testnet`;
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
              Connect your Stacks wallet to view your transaction history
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

  return (
    <AppLayout>
      <div className="container mx-auto px-6 py-12 max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Transaction History</h1>
            <p className="text-muted-foreground text-lg">
              {pendingCount > 0 ? (
                <span className="text-yellow-500">{pendingCount} pending transaction{pendingCount > 1 ? 's' : ''}</span>
              ) : (
                'View your recent transactions'
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={refreshAllPending}
              disabled={isLoading || pendingCount === 0}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Refresh
            </Button>
            {transactions.length > 0 && (
              <Button
                variant="outline"
                onClick={clearHistory}
                className="text-red-400 hover:text-red-300"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear
              </Button>
            )}
          </div>
        </motion.div>

        {/* Transaction List */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                Recent Transactions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <div className="text-center py-12">
                  <History className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No transactions yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Your transaction history will appear here
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {transactions.map((tx, index) => (
                    <motion.div
                      key={tx.txHash || tx.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        {getStatusIcon(tx.status)}
                        <div>
                          <div className="font-medium">{getTypeLabel(tx.type)}</div>
                          <div className="text-sm text-muted-foreground">
                            {tx.amount ? `${tx.amount} ${tx.type.includes('usdcx') || tx.type.includes('supply') ? 'USDCx' : 'STX'}` : ''}
                            {tx.metadata?.collateralAsset && ` • ${tx.metadata.collateralAsset}`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className={`text-sm font-medium ${
                            tx.status === 'confirmed' ? 'text-green-400' :
                            tx.status === 'failed' ? 'text-red-400' :
                            'text-yellow-400'
                          }`}>
                            {tx.status === 'confirmed' ? 'Confirmed' :
                             tx.status === 'failed' ? 'Failed' : 'Pending'}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDistanceToNow(tx.timestamp, { addSuffix: true })}
                          </div>
                        </div>
                        {tx.txHash && (
                          <a
                            href={getExplorerUrl(tx.txHash)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 hover:bg-secondary rounded-lg transition-colors"
                          >
                            <ExternalLink className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                          </a>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default TransactionHistory;
