export interface CacheOpInfo {
  op: 'SET' | 'PUT' | 'EVICT';
  cacheName: string;
  keyExpr: string;
  ttl?: string;
}

export interface FlowHop {
  stepIndex: number;
  funcName: string;
  role: 'handler' | 'service' | 'repository' | string;
  cacheOp: 'SET' | 'PUT' | 'EVICT' | 'UNPROTECTED_WRITE' | '';
  cacheName: string;
  keyExpr: string;
  ttl: string;
  cacheOps?: CacheOpInfo[];
  file: string;
  line: number;
  snippet: string;
}

export interface EndpointNode {
  id: string;
  method: string;
  path: string;
  tag: string;
  handler: string;
  file: string;
  line: number;
  status: 'healthy' | 'warning' | 'error';
  hops: FlowHop[];
}

export interface CacheBucket {
  name: string;
  ttl: string;
  keyPattern: string;
  setters: string[];
  updaters: string[];
  evictors: string[];
  unprotectedWriters: string[];
}

export interface Diagnostic {
  ruleId: string;
  severity: 'warning' | 'error';
  message: string;
  file: string;
  line: number;
  endpointId?: string;
  cacheName?: string;
  suggestion?: string;
}

export interface CacheGraph {
  endpoints: EndpointNode[];
  caches: CacheBucket[];
  diagnostics: Diagnostic[];
}
