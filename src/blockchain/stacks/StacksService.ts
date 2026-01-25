/**
 * Stacks Blockchain Service
 * Handles all Stacks-specific blockchain interactions
 */

import type { ClarityValue } from '@stacks/transactions';
import {
  fetchCallReadOnlyFunction,
  contractPrincipalCV,
  Pc,
  PostConditionMode,
  standardPrincipalCV,
  stringAsciiCV,
  uintCV,
} from '@stacks/transactions';
import { openContractCall } from '@stacks/connect';
import type { WalletInfo, BlockchainTransaction, CollateralAsset, CollateralPosition, SupplyPosition } from '@/types';
import { APP_CONFIG, COLLATERAL_ASSETS } from '@/config';
import { decodeReadOnlyResult, getStacksNetwork, padSymbol } from './clarity';

export class StacksService {
  private getUsdcxContractId(): `${string}.${string}` {
    const { address, contractName } = APP_CONFIG.contracts.usdcxToken;
    return `${address}.${contractName}` as `${string}.${string}`;
  }

  private getLendingPoolContractId(): `${string}.${string}` {
    const { address, contractName } = APP_CONFIG.contracts.lendingPool;
    return `${address}.${contractName}` as `${string}.${string}`;
  }

  private getUsdcxTokenName() {
    return APP_CONFIG.contracts.usdcxToken.tokenName || 'usdcx';
  }

  /**
   * Get STX balance for an address
   * @see https://docs.hiro.so/stacks/api/accounts/stx-balances
   */
  async getSTXBalance(address: string): Promise<number> {
    try {
      // Validate address format - Stacks addresses are 40-41 chars and start with S (mainnet) or ST (testnet)
      if (!address || typeof address !== 'string') {
        console.error('Invalid Stacks address: address is null or not a string');
        return 0;
      }

      if (address.length < 40 || (!address.startsWith('S') && !address.startsWith('ST'))) {
        console.error('Invalid Stacks address format:', address, 'Length:', address.length);
        return 0;
      }

      // Use the correct API URL from config
      const url = `${APP_CONFIG.stacks.apiUrl}/extended/v1/address/${address}/balances`;
      const response = await fetch(url);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`STX balance API error: ${response.status}`, errorText);
        return 0;
      }

      const data = await response.json();

      if (data && data.stx && data.stx.balance) {
        // Balance is returned as string in micro-STX
        return parseInt(data.stx.balance, 10) / 1_000_000;
      }
      return 0;
    } catch (error) {
      console.error('Error fetching STX balance:', error);
      return 0;
    }
  }

  /**
   * Get USDCx balance for an address
   */
  async getUSDCxBalance(address: string): Promise<number> {
    const ftId = `${APP_CONFIG.contracts.usdcxToken.address}.${APP_CONFIG.contracts.usdcxToken.contractName}::${APP_CONFIG.contracts.usdcxToken.tokenName || 'usdcx'}`;
    const balanceUrl = `${APP_CONFIG.stacks.apiUrl}/extended/v1/address/${address}/balances`;
    try {
      const result = await fetchCallReadOnlyFunction({
        contractAddress: APP_CONFIG.contracts.usdcxToken.address,
        contractName: APP_CONFIG.contracts.usdcxToken.contractName,
        functionName: 'get-balance',
        functionArgs: [standardPrincipalCV(address)],
        network: getStacksNetwork(),
        senderAddress: address,
      });

      const balance = decodeReadOnlyResult(result) as bigint;
      const parsed = Number(balance) / 1_000_000;
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }

      // Fallback to balances endpoint if read-only returns 0
      const balanceResponse = await fetch(balanceUrl);
      if (!balanceResponse.ok) return parsed || 0;
      const balanceData = await balanceResponse.json();
      const ftEntry = balanceData?.fungible_tokens?.[ftId];
      const raw = ftEntry?.balance ? Number(ftEntry.balance) : 0;
      return Number.isFinite(raw) ? raw / 1_000_000 : parsed || 0;
    } catch (error) {
      console.warn('Read-only balance failed, falling back to balances endpoint:', error);
      try {
        const balanceResponse = await fetch(balanceUrl);
        if (!balanceResponse.ok) return 0;
        const balanceData = await balanceResponse.json();
        const ftEntry = balanceData?.fungible_tokens?.[ftId];
        const raw = ftEntry?.balance ? Number(ftEntry.balance) : 0;
        return Number.isFinite(raw) ? raw / 1_000_000 : 0;
      } catch (fallbackError) {
        console.error('Error fetching USDCx balance:', fallbackError);
        return 0;
      }
    }
  }

  /**
   * Supply USDCx to lending pool
   */
  async supplyUSDCx(
    wallet: WalletInfo,
    amount: number
  ): Promise<BlockchainTransaction> {
    try {
      const amountMicroUSDCx = Math.floor(amount * 1_000_000); // USDCx has 6 decimals
      const usdcxContractId = this.getUsdcxContractId();
      const usdcxTokenName = this.getUsdcxTokenName();
      const postConditions = [
        Pc.principal(wallet.address)
          .willSendEq(BigInt(amountMicroUSDCx))
          .ft(usdcxContractId, usdcxTokenName),
      ];

      const txId = await this.openContractCall({
        contractAddress: APP_CONFIG.contracts.lendingPool.address,
        contractName: APP_CONFIG.contracts.lendingPool.contractName,
        functionName: 'supply-usdcx',
        functionArgs: [
          uintCV(BigInt(amountMicroUSDCx)),
          contractPrincipalCV(
            APP_CONFIG.contracts.usdcxToken.address,
            APP_CONFIG.contracts.usdcxToken.contractName
          ),
        ],
        postConditions,
        stxAddress: wallet.address,
      });

      const transaction: BlockchainTransaction = {
        id: `${Date.now()}-supply`,
        type: 'supply_collateral',
        chain: 'stacks',
        from: wallet.address,
        to: APP_CONFIG.contracts.lendingPool.address,
        amount: amount.toString(),
        txHash: txId,
        status: 'pending',
        timestamp: Date.now(),
      };

      return transaction;
    } catch (error) {
      console.error('Error supplying USDCx:', error);
      throw error;
    }
  }

  /**
   * Borrow USDCx against collateral
   */
  async borrowUSDCx(
    wallet: WalletInfo,
    collateralAsset: CollateralAsset,
    collateralAmount: number,
    borrowAmount: number
  ): Promise<BlockchainTransaction> {
    try {
      const symbol = padSymbol(collateralAsset.symbol);
      const borrowMicroUSDCx = Math.floor(borrowAmount * 1_000_000);
      const collateralWhole = Math.floor(collateralAmount);
      const usdcxContractId = this.getUsdcxContractId();
      const usdcxTokenName = this.getUsdcxTokenName();
      const lendingPoolContractId = this.getLendingPoolContractId();
      const postConditions = [
        Pc.principal(lendingPoolContractId)
          .willSendEq(BigInt(borrowMicroUSDCx))
          .ft(usdcxContractId, usdcxTokenName),
      ];

      const txId = await this.openContractCall({
        contractAddress: APP_CONFIG.contracts.lendingPool.address,
        contractName: APP_CONFIG.contracts.lendingPool.contractName,
        functionName: 'borrow-usdcx',
        functionArgs: [
          uintCV(BigInt(collateralWhole)),
          stringAsciiCV(symbol),
          uintCV(BigInt(borrowMicroUSDCx)),
          contractPrincipalCV(
            APP_CONFIG.contracts.usdcxToken.address,
            APP_CONFIG.contracts.usdcxToken.contractName
          ),
        ],
        postConditions,
        stxAddress: wallet.address,
      });

      const transaction: BlockchainTransaction = {
        id: `${Date.now()}-borrow`,
        type: 'borrow_usdcx',
        chain: 'stacks',
        from: wallet.address,
        to: APP_CONFIG.contracts.lendingPool.address,
        amount: borrowAmount.toString(),
        txHash: txId,
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          collateralAsset: collateralAsset.symbol,
          collateralAmount: collateralAmount.toString(),
        },
      };

      return transaction;
    } catch (error) {
      console.error('Error borrowing USDCx:', error);
      throw error;
    }
  }

  /**
   * Repay USDCx debt
   */
  async repayUSDCx(
    wallet: WalletInfo,
    amount: number
  ): Promise<BlockchainTransaction> {
    try {
      const amountMicroUSDCx = Math.floor(amount * 1_000_000);
      const usdcxContractId = this.getUsdcxContractId();
      const usdcxTokenName = this.getUsdcxTokenName();
      const postConditions = [
        Pc.principal(wallet.address)
          .willSendEq(BigInt(amountMicroUSDCx))
          .ft(usdcxContractId, usdcxTokenName),
      ];

      const txId = await this.openContractCall({
        contractAddress: APP_CONFIG.contracts.lendingPool.address,
        contractName: APP_CONFIG.contracts.lendingPool.contractName,
        functionName: 'repay-usdcx',
        functionArgs: [
          uintCV(BigInt(amountMicroUSDCx)),
          contractPrincipalCV(
            APP_CONFIG.contracts.usdcxToken.address,
            APP_CONFIG.contracts.usdcxToken.contractName
          ),
        ],
        postConditions,
        stxAddress: wallet.address,
      });

      const transaction: BlockchainTransaction = {
        id: `${Date.now()}-repay`,
        type: 'repay_debt',
        chain: 'stacks',
        from: wallet.address,
        to: APP_CONFIG.contracts.lendingPool.address,
        amount: amount.toString(),
        txHash: txId,
        status: 'pending',
        timestamp: Date.now(),
      };

      return transaction;
    } catch (error) {
      console.error('Error repaying USDCx:', error);
      throw error;
    }
  }

  /**
   * Get user's positions
   */
  async getUserPositions(wallet: WalletInfo): Promise<{
    collateral: CollateralPosition[];
    supply: SupplyPosition[];
  }> {
    try {
      const position = await this.getUserPosition(wallet.address);
      
      console.log('getUserPositions - raw position:', position);
      
      if (!position) {
        console.log('getUserPositions - no position found');
        return { collateral: [], supply: [] };
      }

      const poolStats = await this.getPoolStats();
      const positions: { collateral: CollateralPosition[]; supply: SupplyPosition[] } = {
        collateral: [],
        supply: [],
      };

      // Handle supply position
      if (position.suppliedAmount > 0n) {
        console.log('getUserPositions - found supply position:', {
          suppliedAmount: position.suppliedAmount,
          suppliedAmountFormatted: Number(position.suppliedAmount) / 1_000_000,
        });
        
        positions.supply.push({
          id: position.positionId.toString(),
          userAddress: wallet.address,
          supplyAmount: (Number(position.suppliedAmount) / 1_000_000).toString(),
          supplyValueUsd: Number(position.suppliedAmount) / 1_000_000,
          apy: Number(poolStats.supplyApyBps) / 100,
          earnings: '0',
          earningsValueUsd: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      } else {
        console.log('getUserPositions - no supply position (suppliedAmount is 0)');
      }

      // Handle collateral/borrow position
      if (position.borrowedAmount > 0n || position.collateralAmount > 0n) {
        const symbol = position.collateralSymbol.trim();
        const assetMeta = COLLATERAL_ASSETS.find(asset => asset.symbol === symbol);
        const price = await this.getAssetPrice(symbol);
        const ltv = await this.getAssetLtv(symbol);
        // Convert micro-STX to STX and calculate USD value correctly
        const collateralAmountStx = Number(position.collateralAmount) / 1_000_000;
        const priceUsd = price / 1_000_000; // Convert price from micro-units
        const collateralValue = collateralAmountStx * priceUsd;
        const borrowValue = Number(position.borrowedAmount) / 1_000_000;

        // Get LTV ratio (stored in basis points, so divide by 10000)
        // LTV is for max borrow amount, health factor uses liquidation threshold (LTV + buffer)
        const ltvRatio = Number(ltv) / 10000; // 6500 / 10000 = 0.65 (65%)

        // Calculate health factor using a slightly higher threshold for safety
        // Using 83% of LTV as the safe threshold (liquidation happens at lower LTV)
        const liquidationThreshold = ltvRatio * 0.83; // ~0.54 for STX
        const calculatedHealthFactor = borrowValue > 0
          ? (collateralValue * liquidationThreshold) / borrowValue
          : Infinity; // No debt = infinite health factor

        console.log('getUserPositions - found collateral/borrow position:', {
          collateralAmount: position.collateralAmount,
          collateralAmountStx,
          borrowedAmount: position.borrowedAmount,
          priceUsd,
          collateralValue,
          ltvBps: Number(ltv),
          ltvRatio,
          liquidationThreshold,
          calculatedHealthFactor,
        });

        positions.collateral.push({
          id: position.positionId.toString(),
          userAddress: wallet.address,
          collateralAsset: assetMeta
            ? { ...assetMeta, price: priceUsd, ltv: ltvRatio }
            : {
                symbol,
                name: symbol,
                chain: 'stacks',
                decimals: 6,
                ltv: ltvRatio,
                price: priceUsd,
                icon: 'Ⓢ',
                minCollateral: 0,
                maxCollateral: 0,
              },
          collateralAmount: collateralAmountStx.toString(),
          collateralValueUsd: collateralValue,
          borrowAmount: borrowValue.toString(),
          borrowValueUsd: borrowValue,
          healthFactor: calculatedHealthFactor,
          ltv: ltvRatio,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          status: 'active',
        });
      }

      console.log('getUserPositions - final positions:', positions);
      return positions;
    } catch (error) {
      console.error('Error fetching user positions:', error);
      return {
        collateral: [],
        supply: [],
      };
    }
  }

  /**
   * Broadcast signed transaction
   */
  async broadcastTransaction(tx: string): Promise<string> {
    try {
      const response = await fetch(`${APP_CONFIG.stacks.apiUrl}/v2/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tx,
          dry_run: false,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      return data.txId;
    } catch (error) {
      console.error('Error broadcasting transaction:', error);
      throw error;
    }
  }

  /**
   * Get transaction status
   */
  async getTransactionStatus(txId: string): Promise<{
    status: 'pending' | 'success' | 'error';
    result?: string;
  }> {
    try {
      const url = `${APP_CONFIG.stacks.apiUrl}/v2/transactions/${txId}`;
      const response = await fetch(url);

      if (!response.ok) {
        return { status: 'pending' };
      }

      const data = await response.json();

      if (data.status === 'success') {
        return { status: 'success', result: data.result };
      } else if (data.status === 'abort_by_response' || data.status === 'abort_by_post_condition') {
        return { status: 'error' };
      }

      return { status: 'pending' };
    } catch (error) {
      console.error('Error fetching transaction status:', error);
      return { status: 'pending' };
    }
  }

  async withdrawSupply(wallet: WalletInfo, amount: number): Promise<BlockchainTransaction> {
    const amountMicroUSDCx = Math.floor(amount * 1_000_000);
    const usdcxContractId = this.getUsdcxContractId();
    const usdcxTokenName = this.getUsdcxTokenName();
    const lendingPoolContractId = this.getLendingPoolContractId();
    const postConditions = [
      Pc.principal(lendingPoolContractId)
        .willSendEq(BigInt(amountMicroUSDCx))
        .ft(usdcxContractId, usdcxTokenName),
    ];

    const txId = await this.openContractCall({
      contractAddress: APP_CONFIG.contracts.lendingPool.address,
      contractName: APP_CONFIG.contracts.lendingPool.contractName,
      functionName: 'withdraw-supply',
      functionArgs: [
        uintCV(BigInt(amountMicroUSDCx)),
        contractPrincipalCV(
          APP_CONFIG.contracts.usdcxToken.address,
          APP_CONFIG.contracts.usdcxToken.contractName
        ),
      ],
      postConditions,
      stxAddress: wallet.address,
    });

    return {
      id: `${Date.now()}-withdraw`,
      type: 'withdraw_supply',
      chain: 'stacks',
      from: APP_CONFIG.contracts.lendingPool.address,
      to: wallet.address,
      amount: amount.toString(),
      txHash: txId,
      status: 'pending',
      timestamp: Date.now(),
    };
  }

  async getPoolStats(): Promise<{
    totalSupplied: bigint;
    totalBorrowed: bigint;
    utilizationBps: bigint;
    supplyApyBps: bigint;
    borrowAprBps: bigint;
    paused: boolean;
  }> {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: APP_CONFIG.contracts.lendingPool.address,
      contractName: APP_CONFIG.contracts.lendingPool.contractName,
      functionName: 'get-pool-stats',
      functionArgs: [],
      network: getStacksNetwork(),
      senderAddress: APP_CONFIG.contracts.lendingPool.address,
    });

    const data = decodeReadOnlyResult(result) as {
      'total-supplied': bigint;
      'total-borrowed': bigint;
      'utilization-bps': bigint;
      'supply-apy-bps': bigint;
      'borrow-apr-bps': bigint;
      paused: boolean;
    };

    return {
      totalSupplied: data['total-supplied'],
      totalBorrowed: data['total-borrowed'],
      utilizationBps: data['utilization-bps'],
      supplyApyBps: data['supply-apy-bps'],
      borrowAprBps: data['borrow-apr-bps'],
      paused: data.paused,
    };
  }

  async getUserPosition(address: string): Promise<{
    positionId: bigint;
    owner: string;
    suppliedAmount: bigint;
    suppliedAt: bigint;
    collateralAmount: bigint;
    collateralSymbol: string;
    borrowedAmount: bigint;
    healthFactor: bigint;
  } | null> {
    try {
      const result = await fetchCallReadOnlyFunction({
        contractAddress: APP_CONFIG.contracts.lendingPool.address,
        contractName: APP_CONFIG.contracts.lendingPool.contractName,
        functionName: 'get-user-position-with-id',
        functionArgs: [standardPrincipalCV(address)],
        network: getStacksNetwork(),
        senderAddress: address,
      });

      const decoded = decodeReadOnlyResult(result) as {
        'position-id'?: bigint;
        owner?: string;
        'supplied-amount'?: bigint;
        'supplied-at'?: bigint;
        'supplied-index'?: bigint;
        'collateral-amount'?: bigint;
        'collateral-symbol'?: string;
        'borrowed-amount'?: bigint;
        'borrowed-index'?: bigint;
        'created-at'?: bigint;
        'health-factor'?: bigint;
      } | null;

      console.log('getUserPosition decoded:', decoded);

      if (!decoded) {
        console.log('No position found for address:', address);
        return null;
      }

      return {
        positionId: decoded['position-id'] || 0n,
        owner: decoded.owner || address,
        suppliedAmount: decoded['supplied-amount'] || 0n,
        suppliedAt: decoded['created-at'] || 0n,
        collateralAmount: decoded['collateral-amount'] || 0n,
        collateralSymbol: decoded['collateral-symbol'] || 'STX',
        borrowedAmount: decoded['borrowed-amount'] || 0n,
        healthFactor: decoded['health-factor'] || 0n,
      };
    } catch (error) {
      console.error('Error in getUserPosition:', error);
      return null;
    }
  }

  async getAssetPrice(symbol: string): Promise<number> {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: APP_CONFIG.contracts.lendingPool.address,
      contractName: APP_CONFIG.contracts.lendingPool.contractName,
      functionName: 'get-asset-price',
      functionArgs: [stringAsciiCV(padSymbol(symbol))],
      network: getStacksNetwork(),
      senderAddress: APP_CONFIG.contracts.lendingPool.address,
    });

    const price = decodeReadOnlyResult(result) as bigint;
    return Number(price);
  }

  async getAssetLtv(symbol: string): Promise<number> {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: APP_CONFIG.contracts.lendingPool.address,
      contractName: APP_CONFIG.contracts.lendingPool.contractName,
      functionName: 'get-asset-ltv',
      functionArgs: [stringAsciiCV(padSymbol(symbol))],
      network: getStacksNetwork(),
      senderAddress: APP_CONFIG.contracts.lendingPool.address,
    });

    const ltv = decodeReadOnlyResult(result) as bigint;
    return Number(ltv);
  }

  /**
   * Deposit STX as collateral (trustless on-chain locking)
   */
  async depositSTXCollateral(
    wallet: WalletInfo,
    amount: number
  ): Promise<BlockchainTransaction> {
    try {
      const amountMicroSTX = Math.floor(amount * 1_000_000); // STX has 6 decimals
      const lendingPoolContractId = this.getLendingPoolContractId();

      // Post condition: user will send exactly this amount of STX
      const postConditions = [
        Pc.principal(wallet.address).willSendEq(BigInt(amountMicroSTX)).ustx(),
      ];

      const txId = await this.openContractCall({
        contractAddress: APP_CONFIG.contracts.lendingPool.address,
        contractName: APP_CONFIG.contracts.lendingPool.contractName,
        functionName: 'deposit-stx-collateral',
        functionArgs: [uintCV(BigInt(amountMicroSTX))],
        postConditions,
        stxAddress: wallet.address,
      });

      return {
        id: `${Date.now()}-deposit-stx`,
        type: 'deposit_collateral',
        chain: 'stacks',
        from: wallet.address,
        to: lendingPoolContractId,
        amount: amount.toString(),
        txHash: txId,
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          collateralAsset: 'STX',
        },
      };
    } catch (error) {
      console.error('Error depositing STX collateral:', error);
      throw error;
    }
  }

  /**
   * Withdraw STX collateral (returns STX if health factor allows)
   */
  async withdrawSTXCollateral(
    wallet: WalletInfo,
    amount: number
  ): Promise<BlockchainTransaction> {
    try {
      const amountMicroSTX = Math.floor(amount * 1_000_000);
      const lendingPoolContractId = this.getLendingPoolContractId();

      // Post condition: contract will send exactly this amount of STX
      const postConditions = [
        Pc.principal(lendingPoolContractId).willSendEq(BigInt(amountMicroSTX)).ustx(),
      ];

      const txId = await this.openContractCall({
        contractAddress: APP_CONFIG.contracts.lendingPool.address,
        contractName: APP_CONFIG.contracts.lendingPool.contractName,
        functionName: 'withdraw-stx-collateral',
        functionArgs: [uintCV(BigInt(amountMicroSTX))],
        postConditions,
        stxAddress: wallet.address,
      });

      return {
        id: `${Date.now()}-withdraw-stx`,
        type: 'withdraw_collateral',
        chain: 'stacks',
        from: lendingPoolContractId,
        to: wallet.address,
        amount: amount.toString(),
        txHash: txId,
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          collateralAsset: 'STX',
        },
      };
    } catch (error) {
      console.error('Error withdrawing STX collateral:', error);
      throw error;
    }
  }

  /**
   * Deposit STX and borrow USDCx in a single atomic transaction
   * This is the production-ready function for STX-backed loans
   */
  async depositSTXAndBorrow(
    wallet: WalletInfo,
    stxAmount: number,
    borrowAmount: number
  ): Promise<BlockchainTransaction> {
    try {
      const stxMicroAmount = Math.floor(stxAmount * 1_000_000);
      const borrowMicroAmount = Math.floor(borrowAmount * 1_000_000);
      const lendingPoolContractId = this.getLendingPoolContractId();
      const usdcxContractId = this.getUsdcxContractId();
      const usdcxTokenName = this.getUsdcxTokenName();

      // Post conditions:
      // 1. User will send exactly stxAmount STX (collateral deposit)
      // 2. Contract will send exactly borrowAmount USDCx (loan disbursement)
      const postConditions = [
        Pc.principal(wallet.address).willSendEq(BigInt(stxMicroAmount)).ustx(),
        Pc.principal(lendingPoolContractId)
          .willSendEq(BigInt(borrowMicroAmount))
          .ft(usdcxContractId, usdcxTokenName),
      ];

      const txId = await this.openContractCall({
        contractAddress: APP_CONFIG.contracts.lendingPool.address,
        contractName: APP_CONFIG.contracts.lendingPool.contractName,
        functionName: 'deposit-stx-and-borrow',
        functionArgs: [
          uintCV(BigInt(stxMicroAmount)),
          uintCV(BigInt(borrowMicroAmount)),
          contractPrincipalCV(
            APP_CONFIG.contracts.usdcxToken.address,
            APP_CONFIG.contracts.usdcxToken.contractName
          ),
        ],
        postConditions,
        stxAddress: wallet.address,
      });

      return {
        id: `${Date.now()}-deposit-stx-borrow`,
        type: 'borrow_usdcx',
        chain: 'stacks',
        from: wallet.address,
        to: lendingPoolContractId,
        amount: borrowAmount.toString(),
        txHash: txId,
        status: 'pending',
        timestamp: Date.now(),
        metadata: {
          collateralAsset: 'STX',
          collateralAmount: stxAmount.toString(),
          borrowAmount: borrowAmount.toString(),
        },
      };
    } catch (error) {
      console.error('Error in deposit STX and borrow:', error);
      throw error;
    }
  }

  /**
   * Get user's STX collateral balance
   */
  async getSTXCollateral(address: string): Promise<{
    amount: number;
    lastPrice: number;
    depositedAt: number;
  } | null> {
    try {
      const result = await fetchCallReadOnlyFunction({
        contractAddress: APP_CONFIG.contracts.lendingPool.address,
        contractName: APP_CONFIG.contracts.lendingPool.contractName,
        functionName: 'get-stx-collateral',
        functionArgs: [standardPrincipalCV(address)],
        network: getStacksNetwork(),
        senderAddress: address,
      });

      const decoded = decodeReadOnlyResult(result) as {
        amount?: bigint;
        'last-price'?: bigint;
        'deposited-at'?: bigint;
      } | null;

      if (!decoded || !decoded.amount) return null;

      return {
        amount: Number(decoded.amount) / 1_000_000,
        lastPrice: Number(decoded['last-price'] || 0) / 1_000_000,
        depositedAt: Number(decoded['deposited-at'] || 0),
      };
    } catch (error) {
      console.error('Error fetching STX collateral:', error);
      return null;
    }
  }

  async openContractCall(options: {
    contractAddress: string;
    contractName: string;
    functionName: string;
    functionArgs: ClarityValue[];
    postConditions: any[];
    stxAddress?: string;
  }): Promise<string> {
    const network = getStacksNetwork();
    const connectNetwork =
      APP_CONFIG.network === 'devnet'
        ? 'devnet'
        : APP_CONFIG.network === 'testnet'
          ? 'testnet'
          : 'mainnet';
    return new Promise((resolve, reject) => {
      openContractCall({
        contractAddress: options.contractAddress,
        contractName: options.contractName,
        functionName: options.functionName,
        functionArgs: options.functionArgs,
        network: connectNetwork,
        postConditions: options.postConditions,
        postConditionMode: PostConditionMode.Deny,
        stxAddress: options.stxAddress,
        onFinish: (data) => resolve(data.txId),
        onCancel: () => reject(new Error('Transaction cancelled')),
      });
    });
  }
}

// Export singleton instance
export const stacksService = new StacksService();
