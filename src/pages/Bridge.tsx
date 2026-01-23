import { motion } from "framer-motion";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowRight, Info, Zap, Shield, Clock, ExternalLink } from "lucide-react";
import { BridgeCard } from "@/components/BridgeCard";
import { useWalletConnection } from "@/hooks/wallet/useWalletConnection";
import { useAccount } from "wagmi";
import { getUSDCxConfig, getXReserveConfig } from "@/config";

const Bridge = () => {
  const { isConnected, getWallet } = useWalletConnection();
  const { isConnected: isEthConnected } = useAccount();
  
  const stacksWallet = getWallet('stacks');
  const stacksAddress = stacksWallet?.address;
  const usdcxConfig = getUSDCxConfig();
  const xReserveConfig = getXReserveConfig();
  const estimatedMinutes = 15;

  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold">Bridge</h1>
            <Badge variant="secondary" className="text-xs">
              Powered by Circle xReserve
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Bridge USDC from Ethereum to USDCx on Stacks. Your USDCx is backed 1:1 by USDC.
          </p>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main Bridge Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2"
          >
            <BridgeCard 
              stacksAddress={stacksAddress}
              onBridgeComplete={(txHash) => {
                console.log('Bridge completed:', txHash);
              }}
            />
          </motion.div>

          {/* Info Sidebar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            {/* How it Works */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Info className="h-5 w-5" />
                  How it Works
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-primary">1</span>
                  </div>
                  <div>
                    <p className="font-medium">Deposit USDC</p>
                    <p className="text-sm text-muted-foreground">
                      Lock your USDC in Circle's xReserve contract on Ethereum
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-primary">2</span>
                  </div>
                  <div>
                    <p className="font-medium">Attestation</p>
                    <p className="text-sm text-muted-foreground">
                      Circle verifies your deposit and signs an attestation
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-primary">3</span>
                  </div>
                  <div>
                    <p className="font-medium">Receive USDCx</p>
                    <p className="text-sm text-muted-foreground">
                      USDCx is minted to your Stacks wallet automatically
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Benefits */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="h-5 w-5" />
                  Benefits
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <Shield className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">1:1 Backed</p>
                    <p className="text-sm text-muted-foreground">
                      Every USDCx is backed by real USDC in xReserve
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Fast Bridging</p>
                    <p className="text-sm text-muted-foreground">
                      ~{estimatedMinutes} minutes from deposit to receiving USDCx
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ArrowRight className="h-5 w-5 text-purple-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">No Slippage</p>
                    <p className="text-sm text-muted-foreground">
                      Direct 1:1 conversion, no trading fees
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contract Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Contract Addresses</CardTitle>
                <CardDescription>
                  Official Circle USDCx contracts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="text-muted-foreground mb-1">USDCx on Stacks</p>
                  <a
                    href={`https://explorer.stacks.co/address/${usdcxConfig.address}?chain=${xReserveConfig.network}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs break-all hover:text-primary flex items-center gap-1"
                  >
                    {usdcxConfig.fullContractId}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">xReserve on Ethereum</p>
                  <a
                    href={`https://${xReserveConfig.network === 'mainnet' ? '' : 'sepolia.'}etherscan.io/address/${xReserveConfig.xReserveAddress}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs break-all hover:text-primary flex items-center gap-1"
                  >
                    {xReserveConfig.xReserveAddress}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">USDC on Ethereum</p>
                  <a
                    href={`https://${xReserveConfig.network === 'mainnet' ? '' : 'sepolia.'}etherscan.io/token/${xReserveConfig.usdcAddress}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs break-all hover:text-primary flex items-center gap-1"
                  >
                    {xReserveConfig.usdcAddress}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Bottom Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-8"
        >
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>About USDCx</AlertTitle>
            <AlertDescription>
              USDCx is a SIP-010 token on Stacks, fully backed 1:1 by USDC held in Circle's xReserve 
              smart contract on Ethereum. Circle provides cryptographic attestations for all deposits 
              and withdrawals, ensuring trustless bridging without third-party bridges or wrapped assets.{' '}
              <a 
                href="https://docs.stacks.co/learn/bridging/usdcx" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                Learn more →
              </a>
            </AlertDescription>
          </Alert>
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default Bridge;
