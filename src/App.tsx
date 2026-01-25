import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { http, createConfig } from 'wagmi';
import { sepolia, mainnet } from 'wagmi/chains';
import { WagmiProvider } from 'wagmi';
import { Connect } from '@stacks/connect-react';
import { WalletProvider } from './store/WalletContext';
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Borrow from "./pages/Borrow";
import Supply from "./pages/Supply";
import Markets from "./pages/Markets";
import Bridge from "./pages/Bridge";
import Positions from "./pages/Positions";
import History from "./pages/History";
import NotFound from "./pages/NotFound";
import { APP_CONFIG } from './config';

// Create Wagmi config for Ethereum wallet support
const wagmiConfig = createConfig({
  chains: [APP_CONFIG.network === 'mainnet' ? mainnet : sepolia],
  transports: {
    [sepolia.id]: http(),
    [mainnet.id]: http(),
  },
  ssr: true,
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      staleTime: 10000, // 10 seconds
      refetchOnWindowFocus: true,
    },
  },
});

const App = () => {
  const authOptions = {
    appDetails: {
      name: 'Relayfall',
      icon: `${window.location.origin}/favicon.ico`,
    },
  };

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <Connect authOptions={authOptions}>
          <WalletProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/app" element={<Dashboard />} />
                  <Route path="/app/borrow" element={<Borrow />} />
                  <Route path="/app/supply" element={<Supply />} />
                  <Route path="/app/markets" element={<Markets />} />
                  <Route path="/app/bridge" element={<Bridge />} />
                  <Route path="/app/positions" element={<Positions />} />
                  <Route path="/app/history" element={<History />} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </TooltipProvider>
          </WalletProvider>
        </Connect>
      </QueryClientProvider>
    </WagmiProvider>
  );
};

export default App;
