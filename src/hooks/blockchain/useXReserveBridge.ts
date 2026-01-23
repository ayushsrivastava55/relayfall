/**
 * React Hook for Circle xReserve Bridge
 * Handles USDC → USDCx bridging from Ethereum to Stacks
 * 
 * This hook integrates with wagmi for Ethereum wallet interactions
 * and provides a simple interface for the USDC → USDCx bridge flow.
 */

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useAccount, usePublicClient, useSendTransaction } from 'wagmi';
import { parseUnits, formatUnits, encodeFunctionData, type Address, type Hash } from 'viem';
import { encodeStacksRecipient } from '@/blockchain/ethereum/XReserveService';
import { APP_CONFIG, getUSDCxConfig, getXReserveConfig } from '@/config';

// ============ Types ============

export interface BridgeState {
  step: 'idle' | 'approving' | 'approved' | 'bridging' | 'pending' | 'minting' | 'completed' | 'error';
  approvalTxHash?: Hash;
  bridgeTxHash?: Hash;
  error?: string;
}

export interface UseBridgeReturn {
  // State
  state: BridgeState;
  isLoading: boolean;
  
  // Data
  usdcBalance: string | null;
  allowance: string | null;
  
  // Actions
  approve: (amount: string) => Promise<void>;
  bridge: (amount: string, stacksRecipient: string) => Promise<void>;
  reset: () => void;
  refreshBalances: () => Promise<void>;
  
  // Config
  config: ReturnType<typeof getXReserveConfig>;
}

// ============ ABIs ============

const ERC20_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: 'success', type: 'bool' }],
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: 'balance', type: 'uint256' }],
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ name: 'amount', type: 'uint256' }],
  },
] as const;

const XRESERVE_ABI = [
  {
    name: 'depositToRemote',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'value', type: 'uint256' },
      { name: 'remoteDomain', type: 'uint32' },
      { name: 'remoteRecipient', type: 'bytes32' },
      { name: 'localToken', type: 'address' },
      { name: 'maxFee', type: 'uint256' },
      { name: 'hookData', type: 'bytes' },
    ],
    outputs: [],
  },
  {
    name: 'getDepositFee',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'remoteDomain', type: 'uint32' },
      { name: 'value', type: 'uint256' },
    ],
    outputs: [{ name: 'fee', type: 'uint256' }],
  },
] as const;

// ============ Hook ============

export function useXReserveBridge(): UseBridgeReturn {
  const { address: ethAddress, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const config = useMemo(() => getXReserveConfig(), []);
  const usdcxConfig = useMemo(() => getUSDCxConfig(), []);
  const expectedChainId = config.network === 'mainnet' ? 1 : 11155111;
  const isActiveRef = useRef(true);
  
  // State
  const [state, setState] = useState<BridgeState>({ step: 'idle' });
  const [usdcBalance, setUsdcBalance] = useState<string | null>(null);
  const [allowance, setAllowance] = useState<string | null>(null);

  // Transaction hooks
  const { sendTransactionAsync } = useSendTransaction();

  // Fetch balances using publicClient
  const fetchBalances = useCallback(async () => {
    if (!ethAddress || !publicClient) return;
    
    try {
      // Fetch USDC balance using readContract with type assertion
      const balance = await (publicClient as any).readContract({
        address: config.usdcAddress as Address,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [ethAddress],
      }) as bigint;
      setUsdcBalance(formatUnits(balance, 6));
      
      // Fetch allowance
      const currentAllowance = await (publicClient as any).readContract({
        address: config.usdcAddress as Address,
        abi: ERC20_ABI,
        functionName: 'allowance',
        args: [ethAddress, config.xReserveAddress as Address],
      }) as bigint;
      setAllowance(formatUnits(currentAllowance, 6));
    } catch (error) {
      console.error('Failed to fetch balances:', error);
    }
  }, [ethAddress, publicClient, config]);

  // Fetch balances on mount and when address changes
  useEffect(() => {
    if (isConnected && ethAddress) {
      fetchBalances();
    }
  }, [isConnected, ethAddress, fetchBalances]);

  useEffect(() => {
    return () => {
      isActiveRef.current = false;
    };
  }, []);

  const getUsdcxBalance = useCallback(async (stacksAddress: string): Promise<bigint | null> => {
    try {
      const response = await fetch(
        `${APP_CONFIG.stacks.apiUrl}/extended/v1/address/${stacksAddress}/balances`
      );
      if (!response.ok) {
        throw new Error('Failed to fetch Stacks balances');
      }
      const data = await response.json();
      const tokenId = `${usdcxConfig.address}.${usdcxConfig.contractName}::${usdcxConfig.tokenName}`;
      const token = data?.fungible_tokens?.[tokenId];
      if (!token?.balance) {
        return 0n;
      }
      return BigInt(token.balance);
    } catch (error) {
      console.warn('Failed to fetch USDCx balance:', error);
      return null;
    }
  }, [usdcxConfig]);

  const pollForUsdcxMint = useCallback(async (
    stacksAddress: string,
    initialBalance: bigint | null
  ): Promise<boolean> => {
    const timeoutMs = config.network === 'mainnet' ? 90 * 60 * 1000 : 45 * 60 * 1000;
    const intervalMs = 15000;
    const start = Date.now();
    let baseline = initialBalance;

    while (Date.now() - start < timeoutMs) {
      if (!isActiveRef.current) return false;
      const current = await getUsdcxBalance(stacksAddress);
      if (current !== null) {
        if (baseline === null) {
          baseline = current;
        } else if (current > baseline) {
          return true;
        }
      }
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }

    return false;
  }, [config.network, getUsdcxBalance]);

  // Approve USDC spending
  const approve = useCallback(async (amount: string) => {
    if (!ethAddress || !publicClient) {
      setState({ step: 'error', error: 'Wallet not connected' });
      return;
    }

    try {
      if (publicClient.chain?.id && publicClient.chain.id !== expectedChainId) {
        setState({ 
          step: 'error', 
          error: `Wrong network. Switch to ${config.network === 'mainnet' ? 'Ethereum Mainnet' : 'Sepolia'}.` 
        });
        return;
      }

      const amountNum = Number(amount);
      if (!Number.isFinite(amountNum) || amountNum <= 0) {
        setState({ step: 'error', error: 'Enter a valid amount' });
        return;
      }

      setState({ step: 'approving' });

      const amountWei = parseUnits(amount, 6);
      
      // Encode the approve function call
      const data = encodeFunctionData({
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [config.xReserveAddress as Address, amountWei],
      });

      const hash = await sendTransactionAsync({
        to: config.usdcAddress as Address,
        data,
      });

      setState({ step: 'approving', approvalTxHash: hash });

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== 'success') {
        throw new Error('Approval transaction failed');
      }

      setState({ step: 'approved', approvalTxHash: hash });

      await fetchBalances();
    } catch (error) {
      console.error('Approval failed:', error);
      setState({ 
        step: 'error', 
        error: error instanceof Error ? error.message : 'Approval failed' 
      });
    }
  }, [ethAddress, publicClient, config, expectedChainId, sendTransactionAsync, fetchBalances]);

  // Bridge USDC to USDCx
  const bridge = useCallback(async (amount: string, stacksRecipient: string) => {
    if (!ethAddress || !publicClient) {
      setState({ step: 'error', error: 'Wallet not connected' });
      return;
    }

    if (!stacksRecipient.startsWith('ST') && !stacksRecipient.startsWith('SP')) {
      setState({ step: 'error', error: 'Invalid Stacks address' });
      return;
    }

    try {
      if (publicClient.chain?.id && publicClient.chain.id !== expectedChainId) {
        setState({ 
          step: 'error', 
          error: `Wrong network. Switch to ${config.network === 'mainnet' ? 'Ethereum Mainnet' : 'Sepolia'}.` 
        });
        return;
      }

      const amountNum = Number(amount);
      if (!Number.isFinite(amountNum) || amountNum <= 0) {
        setState({ step: 'error', error: 'Enter a valid amount' });
        return;
      }

      const minDeposit = config.network === 'mainnet' ? 10 : 1;
      if (amountNum < minDeposit) {
        setState({ 
          step: 'error', 
          error: `Minimum deposit is ${minDeposit} USDC` 
        });
        return;
      }

      if (usdcBalance && amountNum > Number(usdcBalance)) {
        setState({ step: 'error', error: 'Insufficient USDC balance' });
        return;
      }

      const ethBalance = await publicClient.getBalance({ address: ethAddress });
      if (ethBalance === 0n) {
        setState({ step: 'error', error: 'Insufficient ETH for gas' });
        return;
      }

      setState({ step: 'bridging' });
      
      const amountWei = parseUnits(amount, 6);
      const remoteRecipient = encodeStacksRecipient(stacksRecipient);
      const initialUsdcxBalance = await getUsdcxBalance(stacksRecipient);
      
      let maxFee = 0n;
      try {
        maxFee = await (publicClient as any).readContract({
          address: config.xReserveAddress as Address,
          abi: XRESERVE_ABI,
          functionName: 'getDepositFee',
          args: [config.stacksDomainId, amountWei],
        }) as bigint;
      } catch {
        maxFee = 0n;
      }

      if (maxFee >= amountWei) {
        setState({ 
          step: 'error', 
          error: 'Deposit fee exceeds or equals amount' 
        });
        return;
      }

      // Encode the depositToRemote function call
      const data = encodeFunctionData({
        abi: XRESERVE_ABI,
        functionName: 'depositToRemote',
        args: [
          amountWei,
          config.stacksDomainId,
          remoteRecipient,
          config.usdcAddress as Address,
          maxFee,
          '0x' as `0x${string}`, // hookData
        ],
      });

      const hash = await sendTransactionAsync({
        to: config.xReserveAddress as Address,
        data,
      });

      setState({ step: 'pending', bridgeTxHash: hash });
      
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== 'success') {
        throw new Error('Bridge transaction failed');
      }

      setState({ step: 'minting', bridgeTxHash: hash });

      const minted = await pollForUsdcxMint(stacksRecipient, initialUsdcxBalance);
      if (!isActiveRef.current) return;

      if (minted) {
        setState({ step: 'completed', bridgeTxHash: hash });
      } else {
        setState({ 
          step: 'error', 
          error: 'USDCx mint not detected yet. Check your Stacks wallet later.' 
        });
      }

      await fetchBalances();
      
    } catch (error) {
      console.error('Bridge failed:', error);
      setState({ 
        step: 'error', 
        error: error instanceof Error ? error.message : 'Bridge transaction failed' 
      });
    }
  }, [
    ethAddress,
    publicClient,
    config,
    expectedChainId,
    sendTransactionAsync,
    usdcBalance,
    fetchBalances,
    getUsdcxBalance,
    pollForUsdcxMint,
  ]);

  // Reset state
  const reset = useCallback(() => {
    setState({ step: 'idle' });
  }, []);

  // Computed loading state
  const isLoading = useMemo(() => {
    return ['approving', 'bridging', 'pending', 'minting'].includes(state.step);
  }, [state.step]);

  return {
    state,
    isLoading,
    usdcBalance,
    allowance,
    approve,
    bridge,
    reset,
    refreshBalances: fetchBalances,
    config,
  };
}

export default useXReserveBridge;
