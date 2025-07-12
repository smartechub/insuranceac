import { 
  users, 
  lifeInsurancePolicies, 
  hospicaseClaims, 
  auditLogs, 
  importLogs,
  type User, 
  type InsertUser,
  type LifeInsurancePolicy,
  type InsertLifeInsurance,
  type UpdateLifeInsurance,
  type HospicaseClaim,
  type InsertHospicase,
  type UpdateHospicase,
  type AuditLog,
  type InsertAuditLog,
  type ImportLog,
  type InsertImportLog
} from "@shared/schema";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  
  // Life Insurance
  getLifeInsurancePolicies(filters?: any): Promise<LifeInsurancePolicy[]>;
  getLifeInsurancePolicy(id: number): Promise<LifeInsurancePolicy | undefined>;
  getLifeInsurancePolicyByPolicyId(policyId: string): Promise<LifeInsurancePolicy | undefined>;
  createLifeInsurancePolicy(policy: InsertLifeInsurance): Promise<LifeInsurancePolicy>;
  updateLifeInsurancePolicy(id: number, policy: UpdateLifeInsurance): Promise<LifeInsurancePolicy | undefined>;
  deleteLifeInsurancePolicy(id: number): Promise<boolean>;
  getLifeInsuranceStats(): Promise<{ total: number; active: number; pending: number; expired: number; claimed: number }>;
  
  // Hospicase
  getHospicaseClaims(filters?: any): Promise<HospicaseClaim[]>;
  getHospicaseClaim(id: number): Promise<HospicaseClaim | undefined>;
  getHospicaseClaimByClaimId(claimId: string): Promise<HospicaseClaim | undefined>;
  createHospicaseClaim(claim: InsertHospicase): Promise<HospicaseClaim>;
  updateHospicaseClaim(id: number, claim: UpdateHospicase): Promise<HospicaseClaim | undefined>;
  deleteHospicaseClaim(id: number): Promise<boolean>;
  getHospicaseStats(): Promise<{ total: number; pending: number; approved: number; settled: number; rejected: number }>;
  
  // Audit Logs
  getAuditLogs(filters?: any): Promise<AuditLog[]>;
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  
  // Import Logs
  getImportLogs(): Promise<ImportLog[]>;
  createImportLog(log: InsertImportLog): Promise<ImportLog>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User> = new Map();
  private lifeInsurancePolicies: Map<number, LifeInsurancePolicy> = new Map();
  private hospicaseClaims: Map<number, HospicaseClaim> = new Map();
  private auditLogs: Map<number, AuditLog> = new Map();
  private importLogs: Map<number, ImportLog> = new Map();
  
  private currentUserId = 1;
  private currentLifeInsuranceId = 1;
  private currentHospicaseId = 1;
  private currentAuditLogId = 1;
  private currentImportLogId = 1;

  constructor() {
    // Create default admin user
    this.createUser({
      email: "admin@insurance.com",
      password: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password
      name: "Admin User",
      role: "admin",
      isActive: true,
    });
  }

  // Users
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const now = new Date();
    const user: User = {
      ...insertUser,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: number, updateUser: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updateUser, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Life Insurance
  async getLifeInsurancePolicies(filters?: any): Promise<LifeInsurancePolicy[]> {
    let policies = Array.from(this.lifeInsurancePolicies.values());
    
    if (filters?.status) {
      policies = policies.filter(p => p.status === filters.status);
    }
    if (filters?.state) {
      policies = policies.filter(p => p.state === filters.state);
    }
    if (filters?.branch) {
      policies = policies.filter(p => p.branch === filters.branch);
    }
    if (filters?.search) {
      const searchTerm = filters.search.toLowerCase();
      policies = policies.filter(p => 
        p.clientName.toLowerCase().includes(searchTerm) ||
        p.clientEmail.toLowerCase().includes(searchTerm) ||
        p.policyId.toLowerCase().includes(searchTerm)
      );
    }
    
    return policies.sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
  }

  async getLifeInsurancePolicy(id: number): Promise<LifeInsurancePolicy | undefined> {
    return this.lifeInsurancePolicies.get(id);
  }

  async getLifeInsurancePolicyByPolicyId(policyId: string): Promise<LifeInsurancePolicy | undefined> {
    return Array.from(this.lifeInsurancePolicies.values()).find(p => p.policyId === policyId);
  }

  async createLifeInsurancePolicy(insertPolicy: InsertLifeInsurance): Promise<LifeInsurancePolicy> {
    const id = this.currentLifeInsuranceId++;
    const now = new Date();
    const policyId = `LI-${now.getFullYear()}-${String(id).padStart(3, '0')}`;
    
    const policy: LifeInsurancePolicy = {
      ...insertPolicy,
      id,
      policyId,
      createdAt: now,
      updatedAt: now,
    };
    
    this.lifeInsurancePolicies.set(id, policy);
    return policy;
  }

  async updateLifeInsurancePolicy(id: number, updatePolicy: UpdateLifeInsurance): Promise<LifeInsurancePolicy | undefined> {
    const policy = this.lifeInsurancePolicies.get(id);
    if (!policy) return undefined;
    
    const updatedPolicy = { ...policy, ...updatePolicy, updatedAt: new Date() };
    this.lifeInsurancePolicies.set(id, updatedPolicy);
    return updatedPolicy;
  }

  async deleteLifeInsurancePolicy(id: number): Promise<boolean> {
    return this.lifeInsurancePolicies.delete(id);
  }

  async getLifeInsuranceStats(): Promise<{ total: number; active: number; pending: number; expired: number; claimed: number }> {
    const policies = Array.from(this.lifeInsurancePolicies.values());
    return {
      total: policies.length,
      active: policies.filter(p => p.status === 'active').length,
      pending: policies.filter(p => p.status === 'pending').length,
      expired: policies.filter(p => p.status === 'expired').length,
      claimed: policies.filter(p => p.status === 'claimed').length,
    };
  }

  // Hospicase
  async getHospicaseClaims(filters?: any): Promise<HospicaseClaim[]> {
    let claims = Array.from(this.hospicaseClaims.values());
    
    if (filters?.status) {
      claims = claims.filter(c => c.status === filters.status);
    }
    if (filters?.hospital) {
      claims = claims.filter(c => c.hospital === filters.hospital);
    }
    if (filters?.search) {
      const searchTerm = filters.search.toLowerCase();
      claims = claims.filter(c => 
        c.patientName.toLowerCase().includes(searchTerm) ||
        c.hospital.toLowerCase().includes(searchTerm) ||
        c.claimId.toLowerCase().includes(searchTerm)
      );
    }
    
    return claims.sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
  }

  async getHospicaseClaim(id: number): Promise<HospicaseClaim | undefined> {
    return this.hospicaseClaims.get(id);
  }

  async getHospicaseClaimByClaimId(claimId: string): Promise<HospicaseClaim | undefined> {
    return Array.from(this.hospicaseClaims.values()).find(c => c.claimId === claimId);
  }

  async createHospicaseClaim(insertClaim: InsertHospicase): Promise<HospicaseClaim> {
    const id = this.currentHospicaseId++;
    const now = new Date();
    const claimId = `HC-${now.getFullYear()}-${String(id).padStart(3, '0')}`;
    
    const claim: HospicaseClaim = {
      ...insertClaim,
      id,
      claimId,
      createdAt: now,
      updatedAt: now,
    };
    
    this.hospicaseClaims.set(id, claim);
    return claim;
  }

  async updateHospicaseClaim(id: number, updateClaim: UpdateHospicase): Promise<HospicaseClaim | undefined> {
    const claim = this.hospicaseClaims.get(id);
    if (!claim) return undefined;
    
    const updatedClaim = { ...claim, ...updateClaim, updatedAt: new Date() };
    this.hospicaseClaims.set(id, updatedClaim);
    return updatedClaim;
  }

  async deleteHospicaseClaim(id: number): Promise<boolean> {
    return this.hospicaseClaims.delete(id);
  }

  async getHospicaseStats(): Promise<{ total: number; pending: number; approved: number; settled: number; rejected: number }> {
    const claims = Array.from(this.hospicaseClaims.values());
    return {
      total: claims.length,
      pending: claims.filter(c => c.status === 'pending').length,
      approved: claims.filter(c => c.status === 'approved').length,
      settled: claims.filter(c => c.status === 'settled').length,
      rejected: claims.filter(c => c.status === 'rejected').length,
    };
  }

  // Audit Logs
  async getAuditLogs(filters?: any): Promise<AuditLog[]> {
    let logs = Array.from(this.auditLogs.values());
    
    if (filters?.userEmail) {
      logs = logs.filter(log => log.userEmail === filters.userEmail);
    }
    if (filters?.action) {
      logs = logs.filter(log => log.action === filters.action);
    }
    if (filters?.module) {
      logs = logs.filter(log => log.module === filters.module);
    }
    if (filters?.dateFrom) {
      logs = logs.filter(log => log.timestamp! >= new Date(filters.dateFrom));
    }
    if (filters?.dateTo) {
      logs = logs.filter(log => log.timestamp! <= new Date(filters.dateTo));
    }
    
    return logs.sort((a, b) => b.timestamp!.getTime() - a.timestamp!.getTime());
  }

  async createAuditLog(insertLog: InsertAuditLog): Promise<AuditLog> {
    const id = this.currentAuditLogId++;
    const log: AuditLog = {
      ...insertLog,
      id,
      timestamp: new Date(),
    };
    
    this.auditLogs.set(id, log);
    return log;
  }

  // Import Logs
  async getImportLogs(): Promise<ImportLog[]> {
    return Array.from(this.importLogs.values()).sort((a, b) => b.timestamp!.getTime() - a.timestamp!.getTime());
  }

  async createImportLog(insertLog: InsertImportLog): Promise<ImportLog> {
    const id = this.currentImportLogId++;
    const log: ImportLog = {
      ...insertLog,
      id,
      timestamp: new Date(),
    };
    
    this.importLogs.set(id, log);
    return log;
  }
}

export const storage = new MemStorage();
