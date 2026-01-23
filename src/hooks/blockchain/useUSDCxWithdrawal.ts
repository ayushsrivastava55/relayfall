/**
 * React Hook for USDCx Withdrawal (Peg-out)
 * Handles USDCx → USDC bridging from Stacks to Ethereum
 * 
 * Reference: https://docs.stacks.co/more-guides/bridging-usdcx
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import { openContractCall } from '@stacks/connect';
import { 
  PostConditionMode,
  bufferCV,
  uintCV,
  cvToJSON,
  hexToCV,
} from '@stacks/transactions';
import { APP_CONFIG } from '@/config';

// ============ Types ============

export interface WithdrawalState {
  step: 'idle' | 'confirming' | 'pending' | 'releasing' | 'completed' | 'error';
  txId?: string;
  error?: string;
}

export interface WithdrawalQuote {
  amount: string;
  fee: string;
  netAmount: string;
  estimatedTime: string;
}

export interface UseWithdrawalReturn {
  state: WithdrawalState;
  isLoading: boolean;
  getQuote: (amount: string) => WithdrawalQuote;
  withdraw: (amount: string, ethRecipient: string) => Promise<void>;
  reset: () => void;
  minAmount: number;
  fee: number;
}

// ============ Constants ============

const WITHDRAWAL_FEE = 4.80;
const MIN_WITHDRAWAL = 4.80;
const ETHEREUM_NATIVE_DOMAIN = 0;

const USDCX_CONTRACT = {
  mainnet: {
    address: 'SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE',
    name: 'usdcx-v1',
  },
  testnet: {
    address: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', 
    name: 'usdcx-v1',
  },
};

// ============ Helpers ============

function encodeEthRecipient(ethAddress: string): Uint8Array {
  const cleanAddress = ethAddress.startsWith('0x') 
    ? ethAddress.slice(2) 
    : ethAddress;
  
  if (cleanAddress.length !== 40) {
    throw new Error('Invalid Ethereum address');
  }
  
  // Left-pad to 32 bytes (12 zero bytes + 20 address bytes)
  const padded = new Uint8Array(32);
  const addressBytes = new Uint8Array(
    cleanAddress.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16))
  );
  padded.set(addressBytes, 12);
  
  return padded;
}

// ============ Hook ============

export function useUSDCxWithdrawal(): UseWithdrawalReturn {
  const [state, setState] = useState<WithdrawalState>({ step: 'idle' });
  const [minAmount, setMinAmount] = useState<number>(MIN_WITHDRAWAL);
  const [feeAmount, setFeeAmount] = useState<number>(WITHDRAWAL_FEE);
  
  const isMainnet = APP_CONFIG.network === 'mainnet';
  const contract = isMainnet ? USDCX_CONTRACT.mainnet : USDCX_CONTRACT.testnet;

  const fetchOnChainAmounts = useCallback(async () => {
    const apiUrl = APP_CONFIG.stacks.apiUrl;
    const sender = contract.address;

    const readOnlyCall = async (functionName: string) => {
      const response = await fetch(
        `${apiUrl}/v2/contracts/call-read/${contract.address}/${contract.name}/${functionName}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sender, arguments: [] }),
        }
      );

      const data = await response.json();
      if (!data.okay) {
        throw new Error(data.cause || 'Read-only call failed');
      }

      const cv = hexToCV(data.result);
      const json = cvToJSON(cv);
      return Number(json.value);
    };

    try {
      const [minMicro, feeMicro] = await Promise.all([
        readOnlyCall('get-min-withdrawal-amount'),
        readOnlyCall('get-withdrawal-fee-amount'),
      ]);

      if (Number.isFinite(minMicro) && minMicro > 0) {
        setMinAmount(minMicro / 1_000_000);
      }
      if (Number.isFinite(feeMicro) && feeMicro >= 0) {
        setFeeAmount(feeMicro / 1_000_000);
      }
    } catch (error) {
      console.warn('Failed to fetch on-chain withdrawal config:', error);
    }
  }, [contract]);

  useEffect(() => {
    fetchOnChainAmounts();
  }, [fetchOnChainAmounts]);

  const getQuote = useCallback((amount: string): WithdrawalQuote => {
    const amountNum = parseFloat(amount) || 0;
    const netAmount = Math.max(0, amountNum - feeAmount);
    
    return {
      amount: amountNum.toFixed(2),
      fee: feeAmount.toFixed(2),
      netAmount: netAmount.toFixed(2),
      estimatedTime: 'Varies',
    };
  }, [feeAmount]);

  const withdraw = useCallback(async (amount: string, ethRecipient: string) => {
    const amountNum = parseFloat(amount);
    
    // Validation
    if (amountNum < minAmount) {
      setState({ step: 'error', error: `Minimum withdrawal is ${minAmount.toFixed(2)} USDCx` });
      return;
    }
    
    if (!ethRecipient.match(/^0x[a-fA-F0-9]{40}$/)) {
      setState({ step: 'error', error: 'Invalid Ethereum address' });
      return;
    }

    try {
      setState({ step: 'confirming' });
      
      const amountMicro = BigInt(Math.floor(amountNum * 1_000_000));
      const recipientBuffer = encodeEthRecipient(ethRecipient);

      await openContractCall({
        contractAddress: contract.address,
        contractName: contract.name,
        functionName: 'burn',
        functionArgs: [
          uintCV(amountMicro),
          uintCV(ETHEREUM_NATIVE_DOMAIN),
          bufferCV(recipientBuffer),
        ],
        postConditionMode: PostConditionMode.Allow,
        onFinish: (data) => {
          setState({ 
            step: 'pending', 
            txId: data.txId,
          });
          
          // After some time, mark as releasing (attestation happens off-chain)
          setTimeout(() => {
            setState(prev => ({ ...prev, step: 'releasing' }));
          }, 30000); // 30 seconds for tx confirmation
        },
        onCancel: () => {
          setState({ step: 'idle' });
        },
      });
    } catch (error) {
      console.error('Withdrawal failed:', error);
      setState({ 
        step: 'error', 
        error: error instanceof Error ? error.message : 'Withdrawal failed' 
      });
    }
  }, [contract, minAmount]);

  const reset = useCallback(() => {
    setState({ step: 'idle' });
  }, []);

  const isLoading = useMemo(() => {
    return ['confirming', 'pending', 'releasing'].includes(state.step);
  }, [state.step]);

  return {
    state,
    isLoading,
    getQuote,
    withdraw,
    reset,
    minAmount,
    fee: feeAmount,
  };
}

export default useUSDCxWithdrawal;
