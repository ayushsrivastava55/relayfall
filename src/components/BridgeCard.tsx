/**
 * Bridge Card Component
 * One-click USDC → USDCx bridging via Circle xReserve
 * 
 * This component provides a seamless interface for users to:
 * 1. Connect their Ethereum wallet
 * 2. Approve USDC spending
 * 3. Bridge USDC to USDCx on Stacks
 */

import { useState, useEffect } from 'react';
import { ArrowRight, CheckCircle2, Loader2, AlertCircle, ExternalLink, Wallet } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useXReserveBridge } from '@/hooks/blockchain/useXReserveBridge';
import { useAccount } from 'wagmi';
import { formatCurrency } from '@/config';

interface BridgeCardProps {
  stacksAddress?: string;
  onBridgeComplete?: (txHash: string) => void;
  className?: string;
}

export function BridgeCard({ stacksAddress, onBridgeComplete, className }: BridgeCardProps) {
  const { address: ethAddress, isConnected: isEthConnected } = useAccount();
  const {
    state,
    isLoading,
    usdcBalance,
    allowance,
    approve,
    bridge,
    reset,
    refreshBalances,
    config,
  } = useXReserveBridge();

  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState(stacksAddress || '');
  const minDeposit = config.network === 'mainnet' ? 10 : 1;

  // Update recipient when stacksAddress prop changes
  useEffect(() => {
    if (stacksAddress) {
      setRecipient(stacksAddress);
    }
  }, [stacksAddress]);

  // Notify parent when bridge completes
  useEffect(() => {
    if (state.step === 'completed' && state.bridgeTxHash && onBridgeComplete) {
      onBridgeComplete(state.bridgeTxHash);
    }
  }, [state.step, state.bridgeTxHash, onBridgeComplete]);

  const handleApprove = async () => {
    if (!amount) return;
    await approve(amount);
  };

  const handleBridge = async () => {
    if (!amount || !recipient) return;
    await bridge(amount, recipient);
  };

  const handleMaxAmount = () => {
    if (usdcBalance) {
      setAmount(usdcBalance);
    }
  };

  const needsApproval = allowance !== null && parseFloat(allowance) < parseFloat(amount || '0');
  const canBridge = (state.step === 'approved' || !needsApproval) && parseFloat(amount || '0') > 0 && recipient;

  // Step indicator
  const getStepNumber = () => {
    switch (state.step) {
      case 'idle': return needsApproval ? 1 : 2;
      case 'approving': return 1;
      case 'approved': return 2;
      case 'bridging': return 2;
      case 'pending': return 3;
      case 'minting': return 3;
      case 'completed': return 3;
      default: return 1;
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">🌉</span>
              Bridge USDC → USDCx
            </CardTitle>
            <CardDescription>
              Bridge USDC from Ethereum to USDCx on Stacks via Circle xReserve
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-xs">
            {config.network === 'mainnet' ? 'Mainnet' : 'Testnet'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Connection Status */}
        {!isEthConnected && (
          <Alert>
            <Wallet className="h-4 w-4" />
            <AlertTitle>Connect Ethereum Wallet</AlertTitle>
            <AlertDescription>
              Please connect your Ethereum wallet to bridge USDC to Stacks.
            </AlertDescription>
          </Alert>
        )}

        {/* Balance Display */}
        {isEthConnected && (
          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
            <div>
              <p className="text-sm text-muted-foreground">Your USDC Balance</p>
              <p className="text-2xl font-bold">
                {usdcBalance ? formatCurrency(parseFloat(usdcBalance)) : '—'}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={refreshBalances}>
              Refresh
            </Button>
          </div>
        )}

        {/* Amount Input */}
        <div className="space-y-2">
          <Label htmlFor="amount">Amount (USDC)</Label>
          <div className="flex gap-2">
            <Input
              id="amount"
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={!isEthConnected || isLoading}
            />
            <Button 
              variant="outline" 
              onClick={handleMaxAmount}
              disabled={!usdcBalance || isLoading}
            >
              Max
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Minimum deposit: {minDeposit} USDC
          </p>
        </div>

        {/* Recipient Input */}
        <div className="space-y-2">
          <Label htmlFor="recipient">Stacks Recipient Address</Label>
          <Input
            id="recipient"
            placeholder="ST1... or SP1..."
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            disabled={isLoading}
          />
          <p className="text-xs text-muted-foreground">
            USDCx will be minted to this Stacks address
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-between py-4">
          {[
            { step: 1, label: 'Approve' },
            { step: 2, label: 'Bridge' },
            { step: 3, label: 'Complete' },
          ].map(({ step, label }) => (
            <div key={step} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  getStepNumber() > step
                    ? 'bg-green-500 text-white'
                    : getStepNumber() === step
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {getStepNumber() > step ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  step
                )}
              </div>
              <span className="ml-2 text-sm">{label}</span>
              {step < 3 && (
                <ArrowRight className="w-4 h-4 mx-4 text-muted-foreground" />
              )}
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          {needsApproval && state.step !== 'approved' && (
            <Button
              className="w-full"
              onClick={handleApprove}
              disabled={!isEthConnected || !amount || isLoading}
            >
              {state.step === 'approving' ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Approving...
                </>
              ) : (
                <>
                  Approve USDC
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          )}

          {(canBridge || state.step === 'approved') && (
            <Button
              className="w-full"
              onClick={handleBridge}
              disabled={!isEthConnected || !canBridge || isLoading}
            >
              {state.step === 'bridging' || state.step === 'pending' || state.step === 'minting' ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {state.step === 'bridging'
                    ? 'Bridging...'
                    : state.step === 'minting'
                    ? 'Waiting for mint...'
                    : 'Waiting for confirmation...'}
                </>
              ) : (
                <>
                  Bridge to Stacks
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          )}
        </div>

        {/* Status Messages */}
        {state.step === 'error' && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              {state.error}
              <Button variant="link" className="p-0 h-auto ml-2" onClick={reset}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {state.step === 'minting' && (
          <Alert>
            <Loader2 className="h-4 w-4 animate-spin" />
            <AlertTitle>Waiting for USDCx Mint</AlertTitle>
            <AlertDescription>
              Your deposit is confirmed. Waiting for attestation and mint on Stacks.
            </AlertDescription>
          </Alert>
        )}

        {state.step === 'completed' && (
          <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <AlertTitle className="text-green-700 dark:text-green-300">USDCx Minted</AlertTitle>
            <AlertDescription className="text-green-600 dark:text-green-400">
              USDCx has been minted to your Stacks address.
              {state.bridgeTxHash && (
                <a
                  href={`https://${config.network === 'mainnet' ? '' : 'sepolia.'}etherscan.io/tx/${state.bridgeTxHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 mt-2 text-green-700 dark:text-green-300 hover:underline"
                >
                  View on Etherscan
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Info Footer */}
        <div className="pt-4 border-t">
          <p className="text-xs text-muted-foreground text-center">
            Powered by{' '}
            <a
              href="https://developers.circle.com/xreserve"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Circle xReserve
            </a>
            {' '}• Domain ID: {config.stacksDomainId}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default BridgeCard;
