import type { ClarityValue } from '@stacks/transactions';
import { cvToJSON } from '@stacks/transactions';
import { STACKS_DEVNET, STACKS_MAINNET, STACKS_TESTNET, createNetwork } from '@stacks/network';
import { APP_CONFIG } from '@/config';

export function getStacksNetwork() {
  const baseNetwork =
    APP_CONFIG.network === 'mainnet'
      ? STACKS_MAINNET
      : APP_CONFIG.network === 'devnet'
        ? STACKS_DEVNET
        : STACKS_TESTNET;
  const network = createNetwork({ network: baseNetwork, client: { baseUrl: APP_CONFIG.stacks.apiUrl } });
  // @stacks/connect inspects coreApiUrl/url to route to custom networks (devnet/localnet)
  (network as any).coreApiUrl = APP_CONFIG.stacks.apiUrl;
  (network as any).url = APP_CONFIG.stacks.apiUrl;
  return network;
}

export function padSymbol(symbol: string, length = 8): string {
  if (symbol.length >= length) return symbol.slice(0, length);
  return symbol.padEnd(length, ' ');
}

function parseClarityJson(value: any): any {
  if (!value || typeof value !== 'object') return value;

  switch (value.type) {
    case 'uint':
    case 'int':
      return BigInt(value.value);
    case 'bool':
      return value.value;
    case 'string-ascii':
    case 'string-utf8':
      return value.value;
    case 'optional':
      if (value.value === null || value.value === undefined) return null;
      return parseClarityJson(value.value);
    case 'tuple': {
      const out: Record<string, any> = {};
      for (const [k, v] of Object.entries(value.value)) {
        out[k] = parseClarityJson(v);
      }
      return out;
    }
    case 'response': {
      if (value.value?.type === 'ok') {
        return parseClarityJson(value.value.value);
      }
      if (value.value?.type === 'err') {
        throw new Error(`Read-only error: ${JSON.stringify(value.value.value)}`);
      }
      return value.value;
    }
    default:
      return value.value ?? value;
  }
}

export function decodeReadOnlyResult(cv: ClarityValue): any {
  const json = cvToJSON(cv);
  return parseClarityJson(json);
}
