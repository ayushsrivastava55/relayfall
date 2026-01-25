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

  // If this object has a 'type' field, it's a Clarity value that needs parsing
  if ('type' in value) {
    const type = value.type;
    
    // Handle string type descriptors (e.g., "(optional ...)", "(tuple ...)")
    if (typeof type === 'string') {
      if (type.startsWith('(optional')) {
        if (!value.value || value.value === null) return null;
        return parseClarityJson(value.value);
      }
      
      if (type.startsWith('(tuple')) {
        if (!value.value || typeof value.value !== 'object') return value.value;
        const out: Record<string, any> = {};
        for (const [k, v] of Object.entries(value.value)) {
          out[k] = parseClarityJson(v);
        }
        return out;
      }
      
      if (type.startsWith('(string-ascii') || type.startsWith('(string-utf8')) {
        return value.value;
      }
    }
    
    // Handle simple type strings
    switch (type) {
      case 'uint':
      case 'int':
        return BigInt(value.value);
      case 'bool':
        return value.value;
      case 'string-ascii':
      case 'string-utf8':
        return value.value;
      case 'principal':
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
        return parseClarityJson(value.value);
      }
      default:
        // For unknown types, try to parse the value if it exists
        if ('value' in value) {
          return parseClarityJson(value.value);
        }
        return value;
    }
  }
  
  // If no 'type' field, might be a plain object - recursively parse its values
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = parseClarityJson(v);
    }
    return out;
  }
  
  return value;
}

export function decodeReadOnlyResult(cv: ClarityValue): any {
  const json = cvToJSON(cv);
  const result = parseClarityJson(json);
  console.log('decodeReadOnlyResult - json:', json);
  console.log('decodeReadOnlyResult - parsed result:', result);
  return result;
}
