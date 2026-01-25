import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Wallet, LayoutDashboard, ArrowDownToLine, ArrowUpFromLine, BarChart3, Menu, X, LogOut, ArrowRightLeft, Layers, History } from "lucide-react";
import { useState } from "react";
import { useWalletConnection } from "@/hooks/wallet/useWalletConnection";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";

interface AppLayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: "/app", label: "Dashboard", icon: LayoutDashboard },
  { path: "/app/bridge", label: "Bridge", icon: ArrowRightLeft },
  { path: "/app/borrow", label: "Borrow", icon: ArrowDownToLine },
  { path: "/app/supply", label: "Supply", icon: ArrowUpFromLine },
  { path: "/app/positions", label: "Positions", icon: Layers },
  { path: "/app/history", label: "History", icon: History },
  { path: "/app/markets", label: "Markets", icon: BarChart3 },
];

export const AppLayout = ({ children }: AppLayoutProps) => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isConnected, connectStacks, disconnectWallet, getWalletAddress } = useWalletConnection();
  const stacksConnected = isConnected('stacks');
  const stacksLabel = stacksConnected ? getWalletAddress('stacks') : 'Connect Stacks';
  
  // Ethereum wallet connection
  const { address: ethAddress, isConnected: isEthConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();
  
  const handleEthConnect = () => {
    connect({ connector: injected() });
  };
  
  const ethLabel = isEthConnected && ethAddress 
    ? `${ethAddress.slice(0, 6)}...${ethAddress.slice(-4)}`
    : 'Connect MetaMask';

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-primary-foreground" fill="currentColor">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeWidth="2" stroke="currentColor" fill="none"/>
              </svg>
            </div>
            <span className="text-foreground font-bold text-lg tracking-tight">RelayFall</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                  location.pathname === item.path
                    ? "text-foreground bg-secondary"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Wallet Connection */}
          <div className="flex items-center gap-2">
            {/* Ethereum Wallet */}
            <Button
              variant="outline"
              size="sm"
              className="hidden md:flex items-center gap-2"
              onClick={isEthConnected ? () => disconnect() : handleEthConnect}
            >
              {isEthConnected ? <LogOut className="w-4 h-4" /> : <Wallet className="w-4 h-4" />}
              <span className="text-xs">{ethLabel}</span>
            </Button>
            
            {/* Stacks Wallet */}
            <Button
              variant="outline"
              size="sm"
              className="hidden md:flex items-center gap-2"
              onClick={stacksConnected ? () => disconnectWallet('stacks') : connectStacks}
            >
              {stacksConnected ? <LogOut className="w-4 h-4" /> : <Wallet className="w-4 h-4" />}
              <span className="text-xs">{stacksLabel}</span>
            </Button>
            
            <button
              className="md:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="md:hidden border-t border-border bg-card p-4"
          >
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                    location.pathname === item.path
                      ? "text-foreground bg-secondary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </Link>
              ))}
              <div className="mt-4 space-y-2">
                <Button
                  variant="outline"
                  className="w-full flex items-center gap-2"
                  onClick={isEthConnected ? () => disconnect() : handleEthConnect}
                >
                  {isEthConnected ? <LogOut className="w-4 h-4" /> : <Wallet className="w-4 h-4" />}
                  {ethLabel}
                </Button>
                <Button
                  variant="outline"
                  className="w-full flex items-center gap-2"
                  onClick={stacksConnected ? () => disconnectWallet('stacks') : connectStacks}
                >
                  {stacksConnected ? <LogOut className="w-4 h-4" /> : <Wallet className="w-4 h-4" />}
                  {stacksLabel}
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </header>

      {/* Main Content */}
      <main className="pt-16">
        {children}
      </main>
    </div>
  );
};
