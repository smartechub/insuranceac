import { z } from 'zod';

// API Configuration Schema
export const apiConfigSchema = z.object({
  name: z.string(),
  baseUrl: z.string().url(),
  apiKey: z.string(),
  timeout: z.number().default(30000),
  retryAttempts: z.number().default(3),
  rateLimitPerMinute: z.number().default(60),
});

export type ApiConfig = z.infer<typeof apiConfigSchema>;

// External API Response Schemas
export const externalPolicySchema = z.object({
  policyId: z.string(),
  policyNumber: z.string(),
  clientName: z.string(),
  clientId: z.string().optional(),
  insurerName: z.string(),
  policyType: z.enum(['life', 'health', 'motor', 'home']),
  premiumAmount: z.number(),
  coverageAmount: z.number(),
  policyStatus: z.enum(['active', 'lapsed', 'cancelled', 'expired']),
  startDate: z.string(),
  endDate: z.string(),
  beneficiaryName: z.string().optional(),
  beneficiaryRelation: z.string().optional(),
  agentName: z.string().optional(),
  agentContact: z.string().optional(),
  lastUpdated: z.string(),
});

export const externalClaimSchema = z.object({
  claimId: z.string(),
  policyNumber: z.string(),
  claimType: z.enum(['death', 'maturity', 'surrender', 'medical', 'accident']),
  claimAmount: z.number(),
  claimStatus: z.enum(['pending', 'processing', 'approved', 'rejected', 'settled']),
  claimDate: z.string(),
  incidentDate: z.string(),
  claimantName: z.string(),
  claimantRelation: z.string().optional(),
  documentStatus: z.enum(['pending', 'complete', 'incomplete']),
  settlementDate: z.string().optional(),
  rejectionReason: z.string().optional(),
  lastUpdated: z.string(),
});

export type ExternalPolicy = z.infer<typeof externalPolicySchema>;
export type ExternalClaim = z.infer<typeof externalClaimSchema>;

// Rate Limiting
class RateLimiter {
  private requests: Map<string, number[]> = new Map();

  canMakeRequest(apiName: string, limit: number): boolean {
    const now = Date.now();
    const windowStart = now - 60000; // 1 minute window
    
    if (!this.requests.has(apiName)) {
      this.requests.set(apiName, []);
    }
    
    const apiRequests = this.requests.get(apiName)!;
    
    // Remove old requests outside the window
    const validRequests = apiRequests.filter(time => time > windowStart);
    this.requests.set(apiName, validRequests);
    
    return validRequests.length < limit;
  }

  recordRequest(apiName: string): void {
    const now = Date.now();
    if (!this.requests.has(apiName)) {
      this.requests.set(apiName, []);
    }
    this.requests.get(apiName)!.push(now);
  }
}

const rateLimiter = new RateLimiter();

// Base API Client
export class BaseInsuranceApi {
  protected config: ApiConfig;
  protected lastRequestTime: number = 0;

  constructor(config: ApiConfig) {
    this.config = config;
  }

  protected async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    // Rate limiting
    if (!rateLimiter.canMakeRequest(this.config.name, this.config.rateLimitPerMinute)) {
      throw new Error(`Rate limit exceeded for ${this.config.name}`);
    }

    // Add delay between requests
    const timeSinceLastRequest = Date.now() - this.lastRequestTime;
    if (timeSinceLastRequest < 1000) {
      await new Promise(resolve => setTimeout(resolve, 1000 - timeSinceLastRequest));
    }

    const url = `${this.config.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`,
      'User-Agent': 'Insurance-Tracker-System/1.0',
      ...options.headers,
    };

    let lastError: Error;
    
    for (let attempt = 0; attempt < this.config.retryAttempts; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

        const response = await fetch(url, {
          ...options,
          headers,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        this.lastRequestTime = Date.now();
        rateLimiter.recordRequest(this.config.name);

        if (!response.ok) {
          if (response.status === 429) {
            // Rate limited, wait and retry
            await new Promise(resolve => setTimeout(resolve, 2000 * (attempt + 1)));
            continue;
          }
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
      } catch (error) {
        lastError = error as Error;
        if (attempt < this.config.retryAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
        }
      }
    }

    throw lastError!;
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.makeRequest('/health');
      return true;
    } catch (error) {
      console.error(`Connection test failed for ${this.config.name}:`, error);
      return false;
    }
  }
}

// LIC API Client
export class LICApi extends BaseInsuranceApi {
  async getPolicies(filters: {
    policyNumber?: string;
    clientId?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
  } = {}): Promise<ExternalPolicy[]> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });

    const data = await this.makeRequest<{ policies: any[] }>(
      `/policies?${params}`
    );

    return data.policies.map(policy => ({
      policyId: policy.policy_id,
      policyNumber: policy.policy_number,
      clientName: policy.client_name,
      clientId: policy.client_id,
      insurerName: 'LIC',
      policyType: 'life',
      premiumAmount: policy.premium_amount,
      coverageAmount: policy.sum_assured,
      policyStatus: this.mapLICStatus(policy.status),
      startDate: policy.commencement_date,
      endDate: policy.maturity_date,
      beneficiaryName: policy.nominee_name,
      beneficiaryRelation: policy.nominee_relation,
      agentName: policy.agent_name,
      agentContact: policy.agent_contact,
      lastUpdated: policy.last_updated,
    }));
  }

  async getClaims(filters: {
    claimNumber?: string;
    policyNumber?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
  } = {}): Promise<ExternalClaim[]> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });

    const data = await this.makeRequest<{ claims: any[] }>(
      `/claims?${params}`
    );

    return data.claims.map(claim => ({
      claimId: claim.claim_id,
      policyNumber: claim.policy_number,
      claimType: this.mapLICClaimType(claim.claim_type),
      claimAmount: claim.claim_amount,
      claimStatus: this.mapLICClaimStatus(claim.status),
      claimDate: claim.claim_date,
      incidentDate: claim.incident_date,
      claimantName: claim.claimant_name,
      claimantRelation: claim.claimant_relation,
      documentStatus: this.mapLICDocumentStatus(claim.document_status),
      settlementDate: claim.settlement_date,
      rejectionReason: claim.rejection_reason,
      lastUpdated: claim.last_updated,
    }));
  }

  private mapLICStatus(status: string): 'active' | 'lapsed' | 'cancelled' | 'expired' {
    switch (status.toLowerCase()) {
      case 'inforce': return 'active';
      case 'lapsed': return 'lapsed';
      case 'surrendered': return 'cancelled';
      case 'matured': return 'expired';
      default: return 'active';
    }
  }

  private mapLICClaimType(type: string): 'death' | 'maturity' | 'surrender' | 'medical' | 'accident' {
    switch (type.toLowerCase()) {
      case 'death': return 'death';
      case 'maturity': return 'maturity';
      case 'surrender': return 'surrender';
      default: return 'death';
    }
  }

  private mapLICClaimStatus(status: string): 'pending' | 'processing' | 'approved' | 'rejected' | 'settled' {
    switch (status.toLowerCase()) {
      case 'registered': return 'pending';
      case 'under_process': return 'processing';
      case 'approved': return 'approved';
      case 'rejected': return 'rejected';
      case 'settled': return 'settled';
      default: return 'pending';
    }
  }

  private mapLICDocumentStatus(status: string): 'pending' | 'complete' | 'incomplete' {
    switch (status.toLowerCase()) {
      case 'received': return 'complete';
      case 'pending': return 'pending';
      case 'incomplete': return 'incomplete';
      default: return 'pending';
    }
  }
}

// HDFC Life API Client
export class HDFCLifeApi extends BaseInsuranceApi {
  async getPolicies(filters: {
    policyNumber?: string;
    clientId?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
  } = {}): Promise<ExternalPolicy[]> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });

    const data = await this.makeRequest<{ data: any[] }>(
      `/api/v1/policies?${params}`
    );

    return data.data.map(policy => ({
      policyId: policy.id,
      policyNumber: policy.policyNumber,
      clientName: policy.policyholderName,
      clientId: policy.policyholderCode,
      insurerName: 'HDFC Life',
      policyType: 'life',
      premiumAmount: policy.premiumAmount,
      coverageAmount: policy.sumAssured,
      policyStatus: this.mapHDFCStatus(policy.policyStatus),
      startDate: policy.policyStartDate,
      endDate: policy.policyEndDate,
      beneficiaryName: policy.nomineeName,
      beneficiaryRelation: policy.nomineeRelation,
      agentName: policy.agentName,
      agentContact: policy.agentMobile,
      lastUpdated: policy.lastModified,
    }));
  }

  async getClaims(filters: {
    claimNumber?: string;
    policyNumber?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
  } = {}): Promise<ExternalClaim[]> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });

    const data = await this.makeRequest<{ data: any[] }>(
      `/api/v1/claims?${params}`
    );

    return data.data.map(claim => ({
      claimId: claim.claimId,
      policyNumber: claim.policyNumber,
      claimType: this.mapHDFCClaimType(claim.claimType),
      claimAmount: claim.claimAmount,
      claimStatus: this.mapHDFCClaimStatus(claim.claimStatus),
      claimDate: claim.claimDate,
      incidentDate: claim.incidentDate,
      claimantName: claim.claimantName,
      claimantRelation: claim.claimantRelation,
      documentStatus: this.mapHDFCDocumentStatus(claim.documentStatus),
      settlementDate: claim.settlementDate,
      rejectionReason: claim.rejectionReason,
      lastUpdated: claim.lastUpdated,
    }));
  }

  private mapHDFCStatus(status: string): 'active' | 'lapsed' | 'cancelled' | 'expired' {
    switch (status.toLowerCase()) {
      case 'active': return 'active';
      case 'lapsed': return 'lapsed';
      case 'cancelled': return 'cancelled';
      case 'matured': return 'expired';
      default: return 'active';
    }
  }

  private mapHDFCClaimType(type: string): 'death' | 'maturity' | 'surrender' | 'medical' | 'accident' {
    switch (type.toLowerCase()) {
      case 'death_claim': return 'death';
      case 'maturity_claim': return 'maturity';
      case 'surrender_claim': return 'surrender';
      default: return 'death';
    }
  }

  private mapHDFCClaimStatus(status: string): 'pending' | 'processing' | 'approved' | 'rejected' | 'settled' {
    switch (status.toLowerCase()) {
      case 'submitted': return 'pending';
      case 'in_progress': return 'processing';
      case 'approved': return 'approved';
      case 'rejected': return 'rejected';
      case 'settled': return 'settled';
      default: return 'pending';
    }
  }

  private mapHDFCDocumentStatus(status: string): 'pending' | 'complete' | 'incomplete' {
    switch (status.toLowerCase()) {
      case 'complete': return 'complete';
      case 'pending': return 'pending';
      case 'incomplete': return 'incomplete';
      default: return 'pending';
    }
  }
}

// API Manager
export class InsuranceApiManager {
  private apis: Map<string, BaseInsuranceApi> = new Map();

  registerApi(name: string, api: BaseInsuranceApi): void {
    this.apis.set(name, api);
  }

  getApi(name: string): BaseInsuranceApi | undefined {
    return this.apis.get(name);
  }

  async testAllConnections(): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};
    
    for (const [name, api] of this.apis) {
      results[name] = await api.testConnection();
    }
    
    return results;
  }

  async syncPolicies(apiName: string, filters: any = {}): Promise<ExternalPolicy[]> {
    const api = this.getApi(apiName);
    if (!api) {
      throw new Error(`API ${apiName} not found`);
    }

    if (api instanceof LICApi || api instanceof HDFCLifeApi) {
      return await api.getPolicies(filters);
    }

    throw new Error(`API ${apiName} does not support policy sync`);
  }

  async syncClaims(apiName: string, filters: any = {}): Promise<ExternalClaim[]> {
    const api = this.getApi(apiName);
    if (!api) {
      throw new Error(`API ${apiName} not found`);
    }

    if (api instanceof LICApi || api instanceof HDFCLifeApi) {
      return await api.getClaims(filters);
    }

    throw new Error(`API ${apiName} does not support claim sync`);
  }
}

// Initialize API Manager
export const apiManager = new InsuranceApiManager();

// Initialize APIs - will be loaded dynamically
export async function initializeApis() {
  // Initialize APIs if environment variables are present, otherwise use demo APIs
  if (process.env.LIC_API_KEY) {
    const licApi = new LICApi({
      name: 'LIC',
      baseUrl: process.env.LIC_API_URL || 'https://api.licindia.com',
      apiKey: process.env.LIC_API_KEY,
      timeout: 30000,
      retryAttempts: 3,
      rateLimitPerMinute: 60,
    });
    apiManager.registerApi('LIC', licApi);
  } else {
    // Use demo API for testing
    const { demoLicApi } = await import('./demo-api');
    apiManager.registerApi('Demo LIC', demoLicApi);
  }

  if (process.env.HDFC_LIFE_API_KEY) {
    const hdfcApi = new HDFCLifeApi({
      name: 'HDFC_Life',
      baseUrl: process.env.HDFC_LIFE_API_URL || 'https://api.hdfclife.com',
      apiKey: process.env.HDFC_LIFE_API_KEY,
      timeout: 30000,
      retryAttempts: 3,
      rateLimitPerMinute: 60,
    });
    apiManager.registerApi('HDFC_Life', hdfcApi);
  } else {
    // Use demo API for testing
    const { demoHdfcApi } = await import('./demo-api');
    apiManager.registerApi('Demo HDFC Life', demoHdfcApi);
  }
}