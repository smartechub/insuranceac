import { ExternalPolicy, ExternalClaim, BaseInsuranceApi } from './insurance-api';

// Demo API for testing external API integration without real API keys
export class DemoInsuranceApi extends BaseInsuranceApi {
  private demoName: string;

  constructor(name: string) {
    super({
      name,
      baseUrl: 'https://demo-api.example.com',
      apiKey: 'demo-key',
      timeout: 30000,
      retryAttempts: 3,
      rateLimitPerMinute: 60,
    });
    this.demoName = name;
  }

  async testConnection(): Promise<boolean> {
    // Always return true for demo
    return true;
  }

  async getPolicies(filters: any = {}): Promise<ExternalPolicy[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const demoPolicies: ExternalPolicy[] = [
      {
        policyId: `${this.demoName}-POL-001`,
        policyNumber: `${this.demoName}-12345678`,
        clientName: 'John Doe',
        clientId: 'CLIENT-001',
        insurerName: this.demoName,
        policyType: 'life',
        premiumAmount: 50000,
        coverageAmount: 1000000,
        policyStatus: 'active',
        startDate: '2023-01-01',
        endDate: '2043-01-01',
        beneficiaryName: 'Jane Doe',
        beneficiaryRelation: 'Spouse',
        agentName: 'Agent Smith',
        agentContact: '9876543210',
        lastUpdated: new Date().toISOString(),
      },
      {
        policyId: `${this.demoName}-POL-002`,
        policyNumber: `${this.demoName}-87654321`,
        clientName: 'Alice Johnson',
        clientId: 'CLIENT-002',
        insurerName: this.demoName,
        policyType: 'life',
        premiumAmount: 75000,
        coverageAmount: 1500000,
        policyStatus: 'active',
        startDate: '2023-06-15',
        endDate: '2043-06-15',
        beneficiaryName: 'Bob Johnson',
        beneficiaryRelation: 'Spouse',
        agentName: 'Agent Jones',
        agentContact: '9876543211',
        lastUpdated: new Date().toISOString(),
      },
      {
        policyId: `${this.demoName}-POL-003`,
        policyNumber: `${this.demoName}-11223344`,
        clientName: 'Robert Wilson',
        clientId: 'CLIENT-003',
        insurerName: this.demoName,
        policyType: 'life',
        premiumAmount: 30000,
        coverageAmount: 500000,
        policyStatus: 'lapsed',
        startDate: '2022-03-10',
        endDate: '2042-03-10',
        beneficiaryName: 'Mary Wilson',
        beneficiaryRelation: 'Spouse',
        agentName: 'Agent Brown',
        agentContact: '9876543212',
        lastUpdated: new Date().toISOString(),
      },
    ];

    // Apply filters if provided
    let filteredPolicies = demoPolicies;
    
    if (filters.policyNumber) {
      filteredPolicies = filteredPolicies.filter(p => 
        p.policyNumber.includes(filters.policyNumber)
      );
    }
    
    if (filters.status) {
      filteredPolicies = filteredPolicies.filter(p => 
        p.policyStatus === filters.status
      );
    }
    
    if (filters.fromDate) {
      filteredPolicies = filteredPolicies.filter(p => 
        p.startDate >= filters.fromDate
      );
    }
    
    if (filters.toDate) {
      filteredPolicies = filteredPolicies.filter(p => 
        p.startDate <= filters.toDate
      );
    }

    return filteredPolicies;
  }

  async getClaims(filters: any = {}): Promise<ExternalClaim[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1200));

    const demoClaims: ExternalClaim[] = [
      {
        claimId: `${this.demoName}-CLM-001`,
        policyNumber: `${this.demoName}-12345678`,
        claimType: 'medical',
        claimAmount: 150000,
        claimStatus: 'pending',
        claimDate: '2024-01-15',
        incidentDate: '2024-01-10',
        claimantName: 'John Doe',
        claimantRelation: 'Self',
        documentStatus: 'complete',
        lastUpdated: new Date().toISOString(),
      },
      {
        claimId: `${this.demoName}-CLM-002`,
        policyNumber: `${this.demoName}-87654321`,
        claimType: 'accident',
        claimAmount: 200000,
        claimStatus: 'approved',
        claimDate: '2024-02-01',
        incidentDate: '2024-01-28',
        claimantName: 'Alice Johnson',
        claimantRelation: 'Self',
        documentStatus: 'complete',
        settlementDate: '2024-02-15',
        lastUpdated: new Date().toISOString(),
      },
      {
        claimId: `${this.demoName}-CLM-003`,
        policyNumber: `${this.demoName}-11223344`,
        claimType: 'death',
        claimAmount: 500000,
        claimStatus: 'settled',
        claimDate: '2024-03-01',
        incidentDate: '2024-02-25',
        claimantName: 'Mary Wilson',
        claimantRelation: 'Spouse',
        documentStatus: 'complete',
        settlementDate: '2024-03-20',
        lastUpdated: new Date().toISOString(),
      },
    ];

    // Apply filters if provided
    let filteredClaims = demoClaims;
    
    if (filters.claimNumber) {
      filteredClaims = filteredClaims.filter(c => 
        c.claimId.includes(filters.claimNumber)
      );
    }
    
    if (filters.status) {
      filteredClaims = filteredClaims.filter(c => 
        c.claimStatus === filters.status
      );
    }
    
    if (filters.fromDate) {
      filteredClaims = filteredClaims.filter(c => 
        c.claimDate >= filters.fromDate
      );
    }
    
    if (filters.toDate) {
      filteredClaims = filteredClaims.filter(c => 
        c.claimDate <= filters.toDate
      );
    }

    return filteredClaims;
  }
}

// Initialize demo APIs
export const demoLicApi = new DemoInsuranceApi('Demo LIC');
export const demoHdfcApi = new DemoInsuranceApi('Demo HDFC Life');