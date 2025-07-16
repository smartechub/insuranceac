import { db } from '../db';
import { lifeInsurancePolicies, hospicaseClaims, auditLogs } from '@shared/schema';
import { apiManager, ExternalPolicy, ExternalClaim } from './insurance-api';
import { storage } from '../storage';
import { eq, and } from 'drizzle-orm';
import { wsManager } from '../websocket';

export interface SyncResult {
  success: boolean;
  totalProcessed: number;
  inserted: number;
  updated: number;
  errors: string[];
  apiName: string;
  syncType: 'policies' | 'claims';
  startTime: Date;
  endTime: Date;
}

export interface SyncOptions {
  apiName: string;
  syncType: 'policies' | 'claims';
  filters?: any;
  dryRun?: boolean;
  userId?: number;
  batchSize?: number;
}

export class SyncService {
  private isRunning = false;
  private currentSync: SyncOptions | null = null;

  async syncPolicies(options: SyncOptions): Promise<SyncResult> {
    if (this.isRunning) {
      throw new Error('Sync is already running');
    }

    this.isRunning = true;
    this.currentSync = options;

    const result: SyncResult = {
      success: false,
      totalProcessed: 0,
      inserted: 0,
      updated: 0,
      errors: [],
      apiName: options.apiName,
      syncType: 'policies',
      startTime: new Date(),
      endTime: new Date(),
    };

    try {
      // Notify sync started
      if (options.userId) {
        wsManager.sendNotificationToUser(options.userId, {
          type: 'system_message',
          data: { apiName: options.apiName, syncType: 'policies' },
          timestamp: new Date(),
          title: 'Sync Started',
          message: `Policy sync from ${options.apiName} has started`,
          priority: 'medium',
        });
      }

      // Fetch external policies
      const externalPolicies = await apiManager.syncPolicies(options.apiName, options.filters);
      result.totalProcessed = externalPolicies.length;

      // Process in batches
      const batchSize = options.batchSize || 50;
      for (let i = 0; i < externalPolicies.length; i += batchSize) {
        const batch = externalPolicies.slice(i, i + batchSize);
        
        for (const externalPolicy of batch) {
          try {
            const syncResult = await this.syncSinglePolicy(externalPolicy, options);
            if (syncResult.action === 'insert') {
              result.inserted++;
            } else if (syncResult.action === 'update') {
              result.updated++;
            }
          } catch (error) {
            result.errors.push(`Policy ${externalPolicy.policyNumber}: ${error.message}`);
          }
        }

        // Progress notification
        if (options.userId) {
          wsManager.sendNotificationToUser(options.userId, {
            type: 'system_message',
            data: { 
              progress: Math.round((i + batch.length) / externalPolicies.length * 100),
              processed: i + batch.length,
              total: externalPolicies.length
            },
            timestamp: new Date(),
            title: 'Sync Progress',
            message: `Processed ${i + batch.length} of ${externalPolicies.length} policies`,
            priority: 'low',
          });
        }
      }

      result.success = result.errors.length === 0;
      result.endTime = new Date();

      // Log the sync operation
      if (options.userId) {
        await storage.createAuditLog({
          userId: options.userId,
          action: 'sync_policies',
          entityType: 'life_insurance',
          entityId: null,
          changes: {
            apiName: options.apiName,
            totalProcessed: result.totalProcessed,
            inserted: result.inserted,
            updated: result.updated,
            errors: result.errors.length,
          },
          ipAddress: '127.0.0.1',
          userAgent: 'System',
        });
      }

      // Notify sync completed
      if (options.userId) {
        wsManager.sendNotificationToUser(options.userId, {
          type: 'system_message',
          data: result,
          timestamp: new Date(),
          title: 'Sync Completed',
          message: `Policy sync completed: ${result.inserted} inserted, ${result.updated} updated`,
          priority: result.success ? 'low' : 'high',
        });
      }

      return result;
    } catch (error) {
      result.success = false;
      result.errors.push(`Sync failed: ${error.message}`);
      result.endTime = new Date();
      
      if (options.userId) {
        wsManager.sendNotificationToUser(options.userId, {
          type: 'system_message',
          data: { error: error.message },
          timestamp: new Date(),
          title: 'Sync Failed',
          message: `Policy sync failed: ${error.message}`,
          priority: 'high',
        });
      }

      return result;
    } finally {
      this.isRunning = false;
      this.currentSync = null;
    }
  }

  async syncClaims(options: SyncOptions): Promise<SyncResult> {
    if (this.isRunning) {
      throw new Error('Sync is already running');
    }

    this.isRunning = true;
    this.currentSync = options;

    const result: SyncResult = {
      success: false,
      totalProcessed: 0,
      inserted: 0,
      updated: 0,
      errors: [],
      apiName: options.apiName,
      syncType: 'claims',
      startTime: new Date(),
      endTime: new Date(),
    };

    try {
      // Notify sync started
      if (options.userId) {
        wsManager.sendNotificationToUser(options.userId, {
          type: 'system_message',
          data: { apiName: options.apiName, syncType: 'claims' },
          timestamp: new Date(),
          title: 'Sync Started',
          message: `Claims sync from ${options.apiName} has started`,
          priority: 'medium',
        });
      }

      // Fetch external claims
      const externalClaims = await apiManager.syncClaims(options.apiName, options.filters);
      result.totalProcessed = externalClaims.length;

      // Process in batches
      const batchSize = options.batchSize || 50;
      for (let i = 0; i < externalClaims.length; i += batchSize) {
        const batch = externalClaims.slice(i, i + batchSize);
        
        for (const externalClaim of batch) {
          try {
            const syncResult = await this.syncSingleClaim(externalClaim, options);
            if (syncResult.action === 'insert') {
              result.inserted++;
            } else if (syncResult.action === 'update') {
              result.updated++;
            }
          } catch (error) {
            result.errors.push(`Claim ${externalClaim.claimId}: ${error.message}`);
          }
        }

        // Progress notification
        if (options.userId) {
          wsManager.sendNotificationToUser(options.userId, {
            type: 'system_message',
            data: { 
              progress: Math.round((i + batch.length) / externalClaims.length * 100),
              processed: i + batch.length,
              total: externalClaims.length
            },
            timestamp: new Date(),
            title: 'Sync Progress',
            message: `Processed ${i + batch.length} of ${externalClaims.length} claims`,
            priority: 'low',
          });
        }
      }

      result.success = result.errors.length === 0;
      result.endTime = new Date();

      // Log the sync operation
      if (options.userId) {
        await storage.createAuditLog({
          userId: options.userId,
          action: 'sync_claims',
          entityType: 'hospicase',
          entityId: null,
          changes: {
            apiName: options.apiName,
            totalProcessed: result.totalProcessed,
            inserted: result.inserted,
            updated: result.updated,
            errors: result.errors.length,
          },
          ipAddress: '127.0.0.1',
          userAgent: 'System',
        });
      }

      // Notify sync completed
      if (options.userId) {
        wsManager.sendNotificationToUser(options.userId, {
          type: 'system_message',
          data: result,
          timestamp: new Date(),
          title: 'Sync Completed',
          message: `Claims sync completed: ${result.inserted} inserted, ${result.updated} updated`,
          priority: result.success ? 'low' : 'high',
        });
      }

      return result;
    } catch (error) {
      result.success = false;
      result.errors.push(`Sync failed: ${error.message}`);
      result.endTime = new Date();
      
      if (options.userId) {
        wsManager.sendNotificationToUser(options.userId, {
          type: 'system_message',
          data: { error: error.message },
          timestamp: new Date(),
          title: 'Sync Failed',
          message: `Claims sync failed: ${error.message}`,
          priority: 'high',
        });
      }

      return result;
    } finally {
      this.isRunning = false;
      this.currentSync = null;
    }
  }

  private async syncSinglePolicy(externalPolicy: ExternalPolicy, options: SyncOptions): Promise<{ action: 'insert' | 'update' | 'skip' }> {
    if (options.dryRun) {
      return { action: 'skip' };
    }

    // Check if policy exists
    const existingPolicy = await storage.getLifeInsurancePolicyByPolicyId(externalPolicy.policyNumber);

    const policyData = {
      policyId: externalPolicy.policyNumber,
      clientName: externalPolicy.clientName,
      clientId: externalPolicy.clientId || '',
      insurerName: externalPolicy.insurerName,
      state: this.extractStateFromInsurer(externalPolicy.insurerName),
      branch: this.extractBranchFromInsurer(externalPolicy.insurerName),
      loanAmount: externalPolicy.premiumAmount,
      claimAmount: externalPolicy.coverageAmount,
      claimStatus: this.mapExternalStatusToInternal(externalPolicy.policyStatus),
      beneficiaryName: externalPolicy.beneficiaryName || '',
      beneficiaryRelation: externalPolicy.beneficiaryRelation || '',
      bankName: externalPolicy.insurerName,
      accountNumber: '',
      ifscCode: '',
      loanStatus: externalPolicy.policyStatus === 'active' ? 'active' : 'closed',
      agentName: externalPolicy.agentName || '',
      agentContact: externalPolicy.agentContact || '',
      dateOfBirth: externalPolicy.startDate,
      gender: '',
      maritalStatus: '',
      occupation: '',
      income: externalPolicy.premiumAmount,
      riskProfile: 'medium',
      medicalHistory: '',
      lastSyncedAt: new Date(),
      externalApiSource: options.apiName,
      externalId: externalPolicy.policyId,
    };

    if (existingPolicy) {
      // Update existing policy
      const updatedPolicy = await storage.updateLifeInsurancePolicy(existingPolicy.id, policyData);
      return { action: 'update' };
    } else {
      // Create new policy
      const newPolicy = await storage.createLifeInsurancePolicy(policyData);
      return { action: 'insert' };
    }
  }

  private async syncSingleClaim(externalClaim: ExternalClaim, options: SyncOptions): Promise<{ action: 'insert' | 'update' | 'skip' }> {
    if (options.dryRun) {
      return { action: 'skip' };
    }

    // Check if claim exists
    const existingClaim = await storage.getHospicaseClaimByClaimId(externalClaim.claimId);

    const claimData = {
      claimId: externalClaim.claimId,
      clientName: externalClaim.claimantName,
      clientId: '', // Will need to be mapped
      state: this.extractStateFromClaim(externalClaim),
      branch: this.extractBranchFromClaim(externalClaim),
      claimAmount: externalClaim.claimAmount,
      claimStatus: this.mapExternalClaimStatusToInternal(externalClaim.claimStatus),
      dateOfAdmission: externalClaim.incidentDate,
      dateOfDischarge: externalClaim.settlementDate || externalClaim.incidentDate,
      numberOfDays: this.calculateDays(externalClaim.incidentDate, externalClaim.settlementDate),
      hospitalName: '', // Will need to be mapped
      doctorName: '',
      treatmentType: this.mapClaimTypeToTreatment(externalClaim.claimType),
      diagnosis: '',
      symptoms: '',
      medicinesPrescribed: '',
      billAmount: externalClaim.claimAmount,
      claimSubmissionDate: externalClaim.claimDate,
      claimProcessingDate: externalClaim.lastUpdated,
      claimSettlementDate: externalClaim.settlementDate,
      bankName: '',
      accountNumber: '',
      ifscCode: '',
      agentName: '',
      agentContact: '',
      lastSyncedAt: new Date(),
      externalApiSource: options.apiName,
      externalId: externalClaim.claimId,
    };

    if (existingClaim) {
      // Update existing claim
      const updatedClaim = await storage.updateHospicaseClaim(existingClaim.id, claimData);
      return { action: 'update' };
    } else {
      // Create new claim
      const newClaim = await storage.createHospicaseClaim(claimData);
      return { action: 'insert' };
    }
  }

  private extractStateFromInsurer(insurerName: string): string {
    // Map insurer names to states (this would be configurable)
    const stateMapping: Record<string, string> = {
      'LIC': 'Multiple',
      'HDFC Life': 'Multiple',
      'ICICI Prudential': 'Multiple',
      'SBI Life': 'Multiple',
    };
    
    return stateMapping[insurerName] || 'Unknown';
  }

  private extractBranchFromInsurer(insurerName: string): string {
    // Map insurer names to branches (this would be configurable)
    const branchMapping: Record<string, string> = {
      'LIC': 'Head Office',
      'HDFC Life': 'Mumbai',
      'ICICI Prudential': 'Mumbai',
      'SBI Life': 'Mumbai',
    };
    
    return branchMapping[insurerName] || 'Unknown';
  }

  private extractStateFromClaim(claim: ExternalClaim): string {
    // This would need to be enhanced with actual location data
    return 'Unknown';
  }

  private extractBranchFromClaim(claim: ExternalClaim): string {
    // This would need to be enhanced with actual location data
    return 'Unknown';
  }

  private mapExternalStatusToInternal(status: string): string {
    const statusMapping: Record<string, string> = {
      'active': 'active',
      'lapsed': 'lapsed',
      'cancelled': 'cancelled',
      'expired': 'matured',
    };
    
    return statusMapping[status] || 'pending';
  }

  private mapExternalClaimStatusToInternal(status: string): string {
    const statusMapping: Record<string, string> = {
      'pending': 'pending',
      'processing': 'pending',
      'approved': 'approved',
      'rejected': 'rejected',
      'settled': 'settled',
    };
    
    return statusMapping[status] || 'pending';
  }

  private mapClaimTypeToTreatment(claimType: string): string {
    const treatmentMapping: Record<string, string> = {
      'death': 'Terminal Care',
      'maturity': 'General',
      'surrender': 'General',
      'medical': 'Medical Treatment',
      'accident': 'Accident Treatment',
    };
    
    return treatmentMapping[claimType] || 'General';
  }

  private calculateDays(startDate: string, endDate?: string): number {
    if (!endDate) return 0;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  }

  getSyncStatus(): { isRunning: boolean; currentSync: SyncOptions | null } {
    return {
      isRunning: this.isRunning,
      currentSync: this.currentSync,
    };
  }

  async cancelSync(): Promise<void> {
    if (this.isRunning) {
      this.isRunning = false;
      this.currentSync = null;
    }
  }
}

export const syncService = new SyncService();