import type { Express } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcrypt";
import multer from "multer";
import * as XLSX from "xlsx";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { authenticate, authorize, authorizePermission, authorizeAnyPermission, generateToken, AuthRequest } from "./middleware/auth";
import { PERMISSIONS } from "@shared/permissions";
import { sendPolicyUpdateEmail, sendClaimUpdateEmail } from "./services/email";
import { logAuditEvent, getClientIP } from "./services/audit";
import { 
  loginSchema, 
  insertUserSchema,
  insertLifeInsuranceSchema,
  updateLifeInsuranceSchema,
  insertHospicaseSchema,
  updateHospicaseSchema,
  insertMasterSheetSchema
} from "@shared/schema";
import { z } from "zod";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit - increased for larger import files
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      if (!user || !user.isActive) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = generateToken(user.id);
      
      await logAuditEvent(user, "login", "auth", undefined, "User logged in", getClientIP(req));

      res.json({ 
        token, 
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name, 
          role: user.role 
        } 
      });
    } catch (error) {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(409).json({ message: "User already exists" });
      }

      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
      });

      const token = generateToken(user.id);
      
      res.status(201).json({ 
        token, 
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name, 
          role: user.role 
        } 
      });
    } catch (error) {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.get("/api/auth/me", authenticate, async (req: AuthRequest, res) => {
    res.json({ 
      user: { 
        id: req.user!.id, 
        email: req.user!.email, 
        name: req.user!.name, 
        role: req.user!.role 
      } 
    });
  });

  // Dashboard routes
  app.get("/api/dashboard/stats", authenticate, async (req: AuthRequest, res) => {
    try {
      const lifeInsuranceStats = await storage.getLifeInsuranceStats();
      const hospicaseStats = await storage.getHospicaseStats();
      
      await logAuditEvent(req.user!, "view", "dashboard", undefined, "Viewed dashboard stats", getClientIP(req));

      res.json({
        lifeInsurance: lifeInsuranceStats,
        hospicase: hospicaseStats,
      });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Life Insurance routes
  app.get("/api/life-insurance", authenticate, authorizePermission(PERMISSIONS.LIFE_INSURANCE_VIEW), async (req: AuthRequest, res) => {
    try {
      const filters = {
        claimStatus: req.query.claimStatus as string,
        state: req.query.state as string,
        branch: req.query.branch as string,
        search: req.query.search as string,
      };

      const policies = await storage.getLifeInsurancePolicies(filters);
      
      await logAuditEvent(req.user!, "view", "life_insurance", undefined, "Viewed life insurance policies", getClientIP(req));

      res.json(policies);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Life Insurance template download endpoint - MUST come before /:id route
  app.get("/api/life-insurance/template", authenticate, async (req: AuthRequest, res) => {
    try {
      const templatePath = path.resolve(process.cwd(), 'public/templates/life-insurance-template.csv');
      console.log("Template path:", templatePath);
      
      // Check if file exists
      if (!fs.existsSync(templatePath)) {
        console.error("Template not found at:", templatePath);
        return res.status(404).json({ message: "Template not found" });
      }

      // Read file content
      const fileContent = fs.readFileSync(templatePath, 'utf8');
      console.log("File content length:", fileContent.length);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="life-insurance-template.csv"');
      res.setHeader('Content-Length', Buffer.byteLength(fileContent, 'utf8'));
      res.send(fileContent);
    } catch (error) {
      console.error("Template error:", error);
      res.status(500).json({ message: "Template download failed" });
    }
  });

  app.get("/api/life-insurance/:id", authenticate, authorizePermission(PERMISSIONS.LIFE_INSURANCE_VIEW), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const policy = await storage.getLifeInsurancePolicy(id);
      
      if (!policy) {
        return res.status(404).json({ message: "Policy not found" });
      }

      await logAuditEvent(req.user!, "view", "life_insurance", policy.id?.toString(), "Viewed policy details", getClientIP(req), policy.loanId, policy.clientId);

      res.json(policy);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/life-insurance", authenticate, authorizePermission(PERMISSIONS.LIFE_INSURANCE_CREATE), async (req: AuthRequest, res) => {
    try {
      const policyData = insertLifeInsuranceSchema.parse(req.body);
      const policy = await storage.createLifeInsurancePolicy(policyData);
      
      await logAuditEvent(req.user!, "create", "life_insurance", policy.id?.toString(), "Created new policy", getClientIP(req), policy.loanId, policy.clientId);

      res.status(201).json(policy);
    } catch (error) {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.put("/api/life-insurance/:id", authenticate, authorizePermission(PERMISSIONS.LIFE_INSURANCE_EDIT), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const policyData = updateLifeInsuranceSchema.parse(req.body);
      
      const existingPolicy = await storage.getLifeInsurancePolicy(id);
      if (!existingPolicy) {
        return res.status(404).json({ message: "Policy not found" });
      }

      const updatedPolicy = await storage.updateLifeInsurancePolicy(id, policyData);
      
      if (policyData.status && policyData.status !== existingPolicy.status) {
        await sendPolicyUpdateEmail(
          existingPolicy.clientEmail,
          existingPolicy.policyId,
          existingPolicy.clientName,
          existingPolicy.status,
          policyData.status
        );
      }

      await logAuditEvent(
        req.user!, 
        "edit", 
        "life_insurance", 
        existingPolicy.id?.toString(), 
        `Updated policy: ${JSON.stringify(policyData)}`, 
        getClientIP(req),
        existingPolicy.loanId,
        existingPolicy.clientId
      );

      res.json(updatedPolicy);
    } catch (error) {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.delete("/api/life-insurance/:id", authenticate, authorizePermission(PERMISSIONS.LIFE_INSURANCE_DELETE), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const policy = await storage.getLifeInsurancePolicy(id);
      
      if (!policy) {
        return res.status(404).json({ message: "Policy not found" });
      }

      const deleted = await storage.deleteLifeInsurancePolicy(id);
      
      if (deleted) {
        await logAuditEvent(req.user!, "delete", "life_insurance", policy.id?.toString(), "Deleted policy", getClientIP(req), policy.loanId, policy.clientId);
        res.json({ message: "Policy deleted successfully" });
      } else {
        res.status(404).json({ message: "Policy not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Life Insurance import/export
  app.post("/api/life-insurance/import", authenticate, authorizePermission(PERMISSIONS.LIFE_INSURANCE_IMPORT), upload.single("file"), async (req: AuthRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      let successCount = 0;
      let errorCount = 0;

      // Helper function to parse Excel dates and string dates
      const parseExcelDate = (value: any) => {
        if (!value) return null;
        
        // If it's already a Date object, return it
        if (value instanceof Date) return value;
        
        // If it's a number (Excel serial date), convert it
        if (typeof value === 'number') {
          // Excel serial date starts from 1900-01-01, but JavaScript Date starts from 1970-01-01
          // Excel serial date 1 = 1900-01-01, so we need to adjust
          const excelEpoch = new Date(1900, 0, 1);
          const daysSinceEpoch = value - 1; // Excel counts from 1, not 0
          return new Date(excelEpoch.getTime() + daysSinceEpoch * 24 * 60 * 60 * 1000);
        }
        
        // If it's a string, try to parse it
        if (typeof value === 'string') {
          // Try different date formats
          const formats = [
            /^\d{2}-\d{2}-\d{2}$/, // DD-MM-YY
            /^\d{2}-\d{2}-\d{4}$/, // DD-MM-YYYY
            /^\d{4}-\d{2}-\d{2}$/, // YYYY-MM-DD
          ];
          
          for (const format of formats) {
            if (format.test(value)) {
              if (value.includes('-')) {
                const parts = value.split('-');
                if (parts[0].length === 2 && parts[2].length === 2) {
                  // DD-MM-YY format, convert YY to 20YY
                  const year = parseInt(parts[2]) + 2000;
                  return new Date(year, parseInt(parts[1]) - 1, parseInt(parts[0]));
                } else if (parts[0].length === 2 && parts[2].length === 4) {
                  // DD-MM-YYYY format
                  return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
                } else if (parts[0].length === 4) {
                  // YYYY-MM-DD format
                  return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                }
              }
            }
          }
          
          // Fallback to standard Date parsing
          const parsed = new Date(value);
          return isNaN(parsed.getTime()) ? null : parsed;
        }
        
        return null;
      };

      // Map CSV columns to database schema
      const mapRowToSchema = (row: any) => {
        return {
          docReceivedDate: parseExcelDate(row["Doc Received Date"]),
          insurerName: row["Insurer Name"] ? String(row["Insurer Name"]) : null,
          recoNonReco: row["Reco/Non-Reco"] ? String(row["Reco/Non-Reco"]) : null,
          state: row["State"] ? String(row["State"]) : null,
          branch: row["Branch"] ? String(row["Branch"]) : null,
          clientId: row["Client ID"] ? String(row["Client ID"]) : null,
          loanId: row["Loan ID"] ? String(row["Loan ID"]) : null,
          covidVishwasLoanId: row["Covid Vishwas Loan ID"] ? String(row["Covid Vishwas Loan ID"]) : null,
          centerId: row["Center ID"] ? String(row["Center ID"]) : null,
          insuranceLoanId: row["Insurance Loan ID"] ? String(row["Insurance Loan ID"]) : null,
          clientName: row["Client Name"] ? String(row["Client Name"]) : null,
          husbandName: row["Husband Name"] ? String(row["Husband Name"]) : null,
          centreName: row["Centre Name"] ? String(row["Centre Name"]) : null,
          deceasedPerson: row["Deceased Person"] ? String(row["Deceased Person"]) : null,
          deceasedPersonName: row["Deceased Person Name"] ? String(row["Deceased Person Name"]) : null,
          age: row["Age"] ? parseInt(String(row["Age"])) : null,
          deathDate: parseExcelDate(row["Death Date"]),
          causeOfDeath: row["Cause of Death"] ? String(row["Cause of Death"]) : null,
          loanAmount: row["Loan Amount"] ? parseFloat(String(row["Loan Amount"])) : null,
          loanName: row["Loan Name"] ? String(row["Loan Name"]) : null,
          fundSource: row["Fund Source"] ? String(row["Fund Source"]) : null,
          loanDisbursementDate: parseExcelDate(row["Loan Disbursement Date"]),
          loanPurpose: row["Loan Purpose"] ? String(row["Loan Purpose"]) : null,
          posAtTimeOfDeath: row["POS at Time of Death"] ? parseFloat(String(row["POS at Time of Death"])) : null,
          clientInsuredAmt: row["Client Insured Amount"] ? parseFloat(String(row["Client Insured Amount"])) : null,
          claimAmount: row["Claim Amount"] ? parseFloat(String(row["Claim Amount"])) : null,
          iclCreatedDate: parseExcelDate(row["ICL Created Date"]),
          days: row["Days"] ? parseInt(String(row["Days"])) : null,
          bucket: row["Bucket"] ? String(row["Bucket"]) : null,
          kyc: row["KYC"] ? String(row["KYC"]) : null,
          bankPassbook: row["Bank Passbook"] ? String(row["Bank Passbook"]) : null,
          claimSentDate: parseExcelDate(row["Claim Sent Date"]),
          coi: row["COI"] ? String(row["COI"]) : null,
          beneficiaryName: row["Beneficiary Name"] ? String(row["Beneficiary Name"]) : null,
          bankName: row["Bank Name"] ? String(row["Bank Name"]) : null,
          bankAccountNo: row["Bank Account No"] ? String(row["Bank Account No"]) : null,
          ifscCode: row["IFSC Code"] ? String(row["IFSC Code"]) : null,
          chequeNeft: row["Cheque/NEFT"] ? String(row["Cheque/NEFT"]) : null,
          chequeSentDate: parseExcelDate(row["Cheque Sent Date"]),
          neftDate: parseExcelDate(row["NEFT Date"]),
          iclStatus: row["ICL Status"] ? String(row["ICL Status"]) : null,
          insuranceLoanClosedDate: parseExcelDate(row["Insurance Loan Closed Date"]),
          claimStatus: row["Claim Status"] ? String(row["Claim Status"]) : "pending",
          remark1: row["Remark1"] ? String(row["Remark1"]) : null,
          remark2: row["Remark2"] ? String(row["Remark2"]) : null,
          remark3: row["Remark3"] ? String(row["Remark3"]) : null,
          clientNeftDate: parseExcelDate(row["Client NEFT Date"]),
          revisedPaymentLightClient: row["Revised Payment Light Client"] ? String(row["Revised Payment Light Client"]) : null,
          me: row["ME"] ? String(row["ME"]) : null,
          amountMissMatchCovidVishwas: row["Amount Miss Match Covid Vishwas"] ? String(row["Amount Miss Match Covid Vishwas"]) : null,
          finfluxBranch: row["Finflux Branch"] ? String(row["Finflux Branch"]) : null,
          loanStatus: row["Loan Status"] ? String(row["Loan Status"]) : null,
        };
      };

      for (const row of data) {
        try {
          console.log("Processing row:", row);
          const mappedData = mapRowToSchema(row);
          console.log("Mapped data:", mappedData);
          const policyData = insertLifeInsuranceSchema.parse(mappedData);
          console.log("Parsed data:", policyData);
          await storage.createLifeInsurancePolicy(policyData);
          successCount++;
        } catch (error) {
          console.error("Row processing error:", error);
          console.error("Row data:", row);
          errorCount++;
        }
      }

      await storage.createImportLog({
        userId: req.user!.id,
        userEmail: req.user!.email,
        module: "life_insurance",
        fileName: req.file.originalname,
        recordCount: data.length,
        successCount,
        errorCount,
      });

      await logAuditEvent(req.user!, "import", "life_insurance", undefined, `Imported ${successCount} policies`, getClientIP(req));

      res.json({ successCount, errorCount, totalCount: data.length });
    } catch (error) {
      res.status(500).json({ message: "Import failed" });
    }
  });



  app.get("/api/life-insurance-export", authenticate, async (req: AuthRequest, res) => {
    try {
      console.log("Life Insurance export started...");
      
      const policies = await storage.getLifeInsurancePolicies({});
      console.log(`Found ${policies.length} life insurance policies`);
      
      // Export all fields including the 16 new query/response tracking fields
      const exportData = policies.map(policy => ({
        id: policy.id,
        srNo: policy.srNo,
        docReceivedDate: policy.docReceivedDate,
        insurerName: policy.insurerName,
        recoNonReco: policy.recoNonReco,
        state: policy.state,
        branch: policy.branch,
        clientId: policy.clientId,
        loanId: policy.loanId,
        covidVishwasLoanId: policy.covidVishwasLoanId,
        centerId: policy.centerId,
        insuranceLoanId: policy.insuranceLoanId,
        clientName: policy.clientName,
        husbandName: policy.husbandName,
        centreName: policy.centreName,
        deceasedPerson: policy.deceasedPerson,
        deceasedPersonName: policy.deceasedPersonName,
        age: policy.age,
        deathDate: policy.deathDate,
        causeOfDeath: policy.causeOfDeath,
        loanAmount: policy.loanAmount,
        loanName: policy.loanName,
        fundSource: policy.fundSource,
        loanDisbursementDate: policy.loanDisbursementDate,
        loanPurpose: policy.loanPurpose,
        posAtTimeOfDeath: policy.posAtTimeOfDeath,
        clientInsuredAmt: policy.clientInsuredAmt,
        claimAmount: policy.claimAmount,
        iclCreatedDate: policy.iclCreatedDate,
        days: policy.days,
        bucket: policy.bucket,
        kyc: policy.kyc,
        bankPassbook: policy.bankPassbook,
        claimSentDate: policy.claimSentDate,
        // 16 new query/response tracking fields (8 value + 8 date pairs)
        firstQueryRaiseByInsuranceTeam: policy.firstQueryRaiseByInsuranceTeam,
        firstQueryRaiseByInsuranceTeamDate: policy.firstQueryRaiseByInsuranceTeamDate,
        firstQueryIntimationByLmf: policy.firstQueryIntimationByLmf,
        firstQueryIntimationByLmfDate: policy.firstQueryIntimationByLmfDate,
        firstResponseFromClient: policy.firstResponseFromClient,
        firstResponseFromClientDate: policy.firstResponseFromClientDate,
        firstDocSubmissionByLmf: policy.firstDocSubmissionByLmf,
        firstDocSubmissionByLmfDate: policy.firstDocSubmissionByLmfDate,
        secondQueryRaiseByInsuranceTeam: policy.secondQueryRaiseByInsuranceTeam,
        secondQueryRaiseByInsuranceTeamDate: policy.secondQueryRaiseByInsuranceTeamDate,
        secondQueryIntimationByLmf: policy.secondQueryIntimationByLmf,
        secondQueryIntimationByLmfDate: policy.secondQueryIntimationByLmfDate,
        secondResponseFromClient: policy.secondResponseFromClient,
        secondResponseFromClientDate: policy.secondResponseFromClientDate,
        secondDocSubmissionByLmf: policy.secondDocSubmissionByLmf,
        secondDocSubmissionByLmfDate: policy.secondDocSubmissionByLmfDate,
        coi: policy.coi,
        beneficiaryName: policy.beneficiaryName,
        bankName: policy.bankName,
        bankAccountNo: policy.bankAccountNo,
        ifscCode: policy.ifscCode,
        chequeNeft: policy.chequeNeft,
        chequeSentDate: policy.chequeSentDate,
        neftDate: policy.neftDate,
        iclStatus: policy.iclStatus,
        insuranceLoanClosedDate: policy.insuranceLoanClosedDate,
        claimStatus: policy.claimStatus,
        remark1: policy.remark1,
        remark2: policy.remark2,
        remark3: policy.remark3,
        clientNeftDate: policy.clientNeftDate,
        revisedPaymentLightClient: policy.revisedPaymentLightClient,
        me: policy.me,
        amountMissMatchCovidVishwas: policy.amountMissMatchCovidVishwas,
        finfluxBranch: policy.finfluxBranch,
        loanStatus: policy.loanStatus,
        createdAt: policy.createdAt,
        updatedAt: policy.updatedAt
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Life Insurance Policies");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="life-insurance-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Life Insurance export error:", error);
      res.status(500).json({ message: "Export failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Hospicase routes
  app.get("/api/hospicase", authenticate, authorizePermission(PERMISSIONS.HOSPICASE_VIEW), async (req: AuthRequest, res) => {
    try {
      const filters = {
        search: req.query.search as string,
        claimId: req.query.claimId as string,
        patientName: req.query.patientName as string,
        clientId: req.query.clientId as string,
        loanId: req.query.loanId as string,
        insurerName: req.query.insurerName as string,
        state: req.query.state as string,
        branch: req.query.branch as string,
        hospital: req.query.hospital as string,
        treatment: req.query.treatment as string,
        claimStatus: req.query.claimStatus as string,
        admissionDateFrom: req.query.admissionDateFrom as string,
        admissionDateTo: req.query.admissionDateTo as string,
        dischargeDateFrom: req.query.dischargeDateFrom as string,
        dischargeDateTo: req.query.dischargeDateTo as string,
        claimAmountFrom: req.query.claimAmountFrom as string,
        claimAmountTo: req.query.claimAmountTo as string,
        settlementStatus: req.query.settlementStatus as string,
        bucket: req.query.bucket as string,
        days: req.query.days as string,
      };

      const claims = await storage.getHospicaseClaims(filters);
      
      await logAuditEvent(req.user!, "view", "hospicase", undefined, "Viewed hospicase claims", getClientIP(req));

      res.json(claims);
    } catch (error) {
      console.error("Hospicase filtering error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Hospicase template download endpoint - MUST come before /:id route
  app.get("/api/hospicase/template", authenticate, async (req: AuthRequest, res) => {
    try {
      const templatePath = path.resolve(process.cwd(), 'public/templates/hospicase-template.csv');
      console.log("Template path:", templatePath);
      
      // Check if file exists
      if (!fs.existsSync(templatePath)) {
        console.error("Template not found at:", templatePath);
        return res.status(404).json({ message: "Template not found" });
      }

      // Read file content
      const fileContent = fs.readFileSync(templatePath, 'utf8');
      console.log("File content length:", fileContent.length);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="hospicase-template.csv"');
      res.setHeader('Content-Length', Buffer.byteLength(fileContent, 'utf8'));
      res.send(fileContent);
    } catch (error) {
      console.error("Template error:", error);
      res.status(500).json({ message: "Template download failed" });
    }
  });

  app.get("/api/hospicase/:id", authenticate, authorizePermission(PERMISSIONS.HOSPICASE_VIEW), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const claim = await storage.getHospicaseClaim(id);
      
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }

      await logAuditEvent(req.user!, "view", "hospicase", claim.claimId, "Viewed claim details", getClientIP(req), claim.loanId, claim.clientId);

      res.json(claim);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/hospicase", authenticate, authorizePermission(PERMISSIONS.HOSPICASE_CREATE), async (req: AuthRequest, res) => {
    try {
      let claimData = insertHospicaseSchema.parse(req.body);
      
      // Auto-calculate days hospitalized if both dates are provided
      if (claimData.dateOfAdmission && claimData.dateOfDischarge) {
        const admissionDate = new Date(claimData.dateOfAdmission);
        const dischargeDate = new Date(claimData.dateOfDischarge);
        
        if (admissionDate && dischargeDate && dischargeDate >= admissionDate) {
          const timeDiff = dischargeDate.getTime() - admissionDate.getTime();
          const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
          claimData = { ...claimData, daysHospitalized: daysDiff };
        }
      }
      
      const claim = await storage.createHospicaseClaim(claimData);
      
      await logAuditEvent(req.user!, "create", "hospicase", claim.claimId, "Created new claim", getClientIP(req), claim.loanId, claim.clientId);

      res.status(201).json(claim);
    } catch (error) {
      console.error("Hospicase creation error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors.map(e => `${e.path.join('.')}: ${e.message}`)
        });
      }
      res.status(400).json({ 
        message: error.message || "Failed to create claim",
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  });

  app.put("/api/hospicase/:id", authenticate, authorizePermission(PERMISSIONS.HOSPICASE_EDIT), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      let claimData = updateHospicaseSchema.parse(req.body);
      
      // Auto-calculate days hospitalized if both dates are provided
      if (claimData.dateOfAdmission && claimData.dateOfDischarge) {
        const admissionDate = new Date(claimData.dateOfAdmission);
        const dischargeDate = new Date(claimData.dateOfDischarge);
        
        if (admissionDate && dischargeDate && dischargeDate >= admissionDate) {
          const timeDiff = dischargeDate.getTime() - admissionDate.getTime();
          const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
          claimData = { ...claimData, daysHospitalized: daysDiff };
        }
      }
      
      const existingClaim = await storage.getHospicaseClaim(id);
      if (!existingClaim) {
        return res.status(404).json({ message: "Claim not found" });
      }

      const updatedClaim = await storage.updateHospicaseClaim(id, claimData);
      
      if (claimData.status && claimData.status !== existingClaim.status && existingClaim.patientEmail) {
        await sendClaimUpdateEmail(
          existingClaim.patientEmail,
          existingClaim.claimId,
          existingClaim.patientName,
          existingClaim.status,
          claimData.status
        );
      }

      await logAuditEvent(
        req.user!, 
        "edit", 
        "hospicase", 
        existingClaim.claimId, 
        `Updated claim: ${JSON.stringify(claimData)}`, 
        getClientIP(req),
        existingClaim.loanId,
        existingClaim.clientId
      );

      res.json(updatedClaim);
    } catch (error) {
      console.error("Hospicase update error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors.map(e => `${e.path.join('.')}: ${e.message}`)
        });
      }
      res.status(400).json({ 
        message: error.message || "Failed to update claim",
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  });

  app.delete("/api/hospicase/:id", authenticate, authorizePermission(PERMISSIONS.HOSPICASE_DELETE), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const claim = await storage.getHospicaseClaim(id);
      
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }

      const deleted = await storage.deleteHospicaseClaim(id);
      
      if (deleted) {
        await logAuditEvent(req.user!, "delete", "hospicase", claim.claimId, "Deleted claim", getClientIP(req), claim.loanId, claim.clientId);
        res.json({ message: "Claim deleted successfully" });
      } else {
        res.status(404).json({ message: "Claim not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Hospicase import/export
  app.post("/api/hospicase/import", authenticate, authorizePermission(PERMISSIONS.HOSPICASE_IMPORT), upload.single("file"), async (req: AuthRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);
      
      console.log("Raw data from Excel:", data);

      let successCount = 0;
      let errorCount = 0;

      // Helper function to parse Excel dates and string dates
      const parseExcelDate = (value: any) => {
        if (!value) return null;
        
        // If it's already a Date object, return it
        if (value instanceof Date) return value;
        
        // If it's a number (Excel serial date), convert it
        if (typeof value === 'number') {
          // Excel serial date starts from 1900-01-01, but JavaScript Date starts from 1970-01-01
          // Excel serial date 1 = 1900-01-01, so we need to adjust
          const excelEpoch = new Date(1900, 0, 1);
          const daysSinceEpoch = value - 1; // Excel counts from 1, not 0
          return new Date(excelEpoch.getTime() + daysSinceEpoch * 24 * 60 * 60 * 1000);
        }
        
        // If it's a string, try to parse it
        if (typeof value === 'string') {
          // Try different date formats
          const formats = [
            /^\d{2}-\d{2}-\d{2}$/, // DD-MM-YY
            /^\d{2}-\d{2}-\d{4}$/, // DD-MM-YYYY
            /^\d{4}-\d{2}-\d{2}$/, // YYYY-MM-DD
          ];
          
          for (const format of formats) {
            if (format.test(value)) {
              if (value.includes('-')) {
                const parts = value.split('-');
                if (parts[0].length === 2 && parts[2].length === 2) {
                  // DD-MM-YY format, convert YY to 20YY
                  const year = parseInt(parts[2]) + 2000;
                  return new Date(year, parseInt(parts[1]) - 1, parseInt(parts[0]));
                } else if (parts[0].length === 2 && parts[2].length === 4) {
                  // DD-MM-YYYY format
                  return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
                } else if (parts[0].length === 4) {
                  // YYYY-MM-DD format
                  return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                }
              }
            }
          }
          
          // Fallback to standard Date parsing
          const parsed = new Date(value);
          return isNaN(parsed.getTime()) ? null : parsed;
        }
        
        return null;
      };

      // Map CSV columns to database schema
      const mapRowToSchema = (row: any) => {
        const dateOfAdmission = parseExcelDate(row["Date of Admission"]);
        const dateOfDischarge = parseExcelDate(row["Date of Discharge"]);
        
        // Auto-calculate days hospitalized if both dates are available
        let daysHospitalized = null;
        if (dateOfAdmission && dateOfDischarge) {
          const timeDiff = dateOfDischarge.getTime() - dateOfAdmission.getTime();
          daysHospitalized = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1; // Add 1 to include both admission and discharge days
        } else if (row["Days Hospitalized"]) {
          // Fallback to manual value if dates are not available
          daysHospitalized = parseInt(String(row["Days Hospitalized"]));
        }
        
        return {
          insurerName: row["Insurer Name"] ? String(row["Insurer Name"]) : "Unknown",
          recDate: parseExcelDate(row["Rec Date"]),
          days: row["Days"] ? parseInt(String(row["Days"])) : null,
          bucket: row["Bucket"] ? String(row["Bucket"]) : null,
          state: row["State"] ? String(row["State"]) : "Unknown",
          branch: row["Branch"] ? String(row["Branch"]) : "Unknown",
          clientId: row["Client ID"] ? String(row["Client ID"]) : "Unknown",
          loanId: row["Loan ID"] ? String(row["Loan ID"]) : "Unknown",
          centarName: row["Centar Name"] ? String(row["Centar Name"]) : null,
          clientName: row["Client Name"] ? String(row["Client Name"]) : "Unknown",
          nameOfInsuredPerson: row["Name of Insured Person"] ? String(row["Name of Insured Person"]) : "Unknown",
          clientSpouse: row["Client - Spouse"] ? String(row["Client - Spouse"]) : null,
          spouseName: row["Spouse Name"] ? String(row["Spouse Name"]) : null,
          dateOfAdmission,
          dateOfDischarge,
          daysHospitalized,
          claimAmount: row["Claim Amount"] ? String(row["Claim Amount"]) : "0",
          policyStartDate: parseExcelDate(row["Policy Start Date-Enrolment Date"]),
          policyNumber: row["Policy No"] ? String(row["Policy No"]) : "N/A",
          claimStatus: row["Claim Status"] ? String(row["Claim Status"]) : "pending",
          instructionReferenceNumber: row["Instruction Reference Number"] ? String(row["Instruction Reference Number"]) : null,
          customerReferenceNumber: row["Customer Reference Number"] ? String(row["Customer Reference Number"]) : null,
          neftDate: parseExcelDate(row["NEFT Date"]),
          neftAmount: row["Amount"] ? String(row["Amount"]) : null,
          requiredDocuments: row["Required Documents"] ? String(row["Required Documents"]) : null,
          finalRemarks: row["Final remarks"] ? String(row["Final remarks"]) : null,
          remark1: row["Remark1"] ? String(row["Remark1"]) : null,
          me: row["ME"] ? String(row["ME"]) : null,
          documentUp: row["Document UP"] ? String(row["Document UP"]) : null,
          docBunchAg2: row["DOC Bunch+AG2"] ? String(row["DOC Bunch+AG2"]) : null,
          hn: row["hn"] ? String(row["hn"]) : null,
          name: row["Name"] ? String(row["Name"]) : null,
          loanStatus: row["Loan Status"] ? String(row["Loan Status"]) : null,
          finfluxBranch: row["Finflux Branch"] ? String(row["Finflux Branch"]) : null,
          remark: row["Remark"] ? String(row["Remark"]) : null,
          newLoanStatus: row["New Loan Status"] ? String(row["New Loan Status"]) : null,
          moJustifiedDays: row["MO (Justified Days)"] ? parseInt(String(row["MO (Justified Days)"])) : null,
        };
      };

      for (const row of data) {
        try {
          console.log("Processing row:", row);
          const mappedData = mapRowToSchema(row);
          console.log("Mapped data:", mappedData);
          const claimData = insertHospicaseSchema.parse(mappedData);
          console.log("Parsed data:", claimData);
          await storage.createHospicaseClaim(claimData);
          successCount++;
        } catch (error) {
          console.error("Row processing error:", error);
          console.error("Row data:", row);
          errorCount++;
        }
      }

      await storage.createImportLog({
        userId: req.user!.id,
        userEmail: req.user!.email,
        module: "hospicase",
        fileName: req.file.originalname,
        recordCount: data.length,
        successCount,
        errorCount,
      });

      await logAuditEvent(req.user!, "import", "hospicase", undefined, `Imported ${successCount} claims`, getClientIP(req));

      res.json({ successCount, errorCount, totalCount: data.length });
    } catch (error) {
      res.status(500).json({ message: "Import failed" });
    }
  });



  app.get("/api/hospicase-export", authenticate, async (req: AuthRequest, res) => {
    try {
      console.log("Hospicase export started...");
      
      const claims = await storage.getHospicaseClaims({});
      console.log(`Found ${claims.length} hospicase claims`);
      
      // Export all fields including the 16 new query/response tracking fields
      const exportData = claims.map(claim => ({
        id: claim.id,
        claimId: claim.claimId,
        insurerName: claim.insurerName,
        recDate: claim.recDate,
        days: claim.days,
        bucket: claim.bucket,
        state: claim.state,
        branch: claim.branch,
        clientId: claim.clientId,
        loanId: claim.loanId,
        centarName: claim.centarName,
        clientName: claim.clientName,
        nameOfInsuredPerson: claim.nameOfInsuredPerson,
        clientSpouse: claim.clientSpouse,
        spouseName: claim.spouseName,
        dateOfAdmission: claim.dateOfAdmission,
        dateOfDischarge: claim.dateOfDischarge,
        daysHospitalized: claim.daysHospitalized,
        claimAmount: claim.claimAmount,
        policyStartDate: claim.policyStartDate,
        policyNumber: claim.policyNumber,
        claimStatus: claim.claimStatus,
        instructionReferenceNumber: claim.instructionReferenceNumber,
        customerReferenceNumber: claim.customerReferenceNumber,
        neftDate: claim.neftDate,
        neftAmount: claim.neftAmount,
        requiredDocuments: claim.requiredDocuments,
        finalRemarks: claim.finalRemarks,
        remark1: claim.remark1,
        me: claim.me,
        documentUp: claim.documentUp,
        docBunchAg2: claim.docBunchAg2,
        hn: claim.hn,
        name: claim.name,
        loanStatus: claim.loanStatus,
        finfluxBranch: claim.finfluxBranch,
        remark: claim.remark,
        newLoanStatus: claim.newLoanStatus,
        moJustifiedDays: claim.moJustifiedDays,
        // 16 new query/response tracking fields (8 value + 8 date pairs)
        firstQueryRaiseByInsuranceTeam: claim.firstQueryRaiseByInsuranceTeam,
        firstQueryRaiseByInsuranceTeamDate: claim.firstQueryRaiseByInsuranceTeamDate,
        firstQueryIntimationByLmf: claim.firstQueryIntimationByLmf,
        firstQueryIntimationByLmfDate: claim.firstQueryIntimationByLmfDate,
        firstResponseFromClient: claim.firstResponseFromClient,
        firstResponseFromClientDate: claim.firstResponseFromClientDate,
        firstDocSubmissionByLmf: claim.firstDocSubmissionByLmf,
        firstDocSubmissionByLmfDate: claim.firstDocSubmissionByLmfDate,
        secondQueryRaiseByInsuranceTeam: claim.secondQueryRaiseByInsuranceTeam,
        secondQueryRaiseByInsuranceTeamDate: claim.secondQueryRaiseByInsuranceTeamDate,
        secondQueryIntimationByLmf: claim.secondQueryIntimationByLmf,
        secondQueryIntimationByLmfDate: claim.secondQueryIntimationByLmfDate,
        secondResponseFromClient: claim.secondResponseFromClient,
        secondResponseFromClientDate: claim.secondResponseFromClientDate,
        secondDocSubmissionByLmf: claim.secondDocSubmissionByLmf,
        secondDocSubmissionByLmfDate: claim.secondDocSubmissionByLmfDate,
        createdAt: claim.createdAt,
        updatedAt: claim.updatedAt
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Hospicase Claims");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="hospicase-claims-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Hospicase export error:", error);
      res.status(500).json({ message: "Export failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Master Sheet routes
  app.get("/api/master-sheet", authenticate, authorizePermission(PERMISSIONS.MASTER_SHEET_VIEW), async (req: AuthRequest, res) => {
    try {
      const filters = {
        search: req.query.search as string,
        state: req.query.state as string,
        branch: req.query.branch as string,
      };

      const entries = await storage.getMasterSheetEntries(filters);
      
      await logAuditEvent(req.user!, "view", "master_sheet", undefined, "Viewed master sheet entries", getClientIP(req));

      res.json(entries);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Auto-population endpoint for getting Master Sheet data by Client ID and Loan ID
  app.get("/api/master-sheet/lookup", authenticate, async (req: AuthRequest, res) => {
    try {
      const { clientId, loanId } = req.query;
      
      // Support lookup by both clientId+loanId or just loanId
      if (!loanId) {
        return res.status(400).json({ message: "Loan ID is required" });
      }

      let entry;
      if (clientId) {
        // Lookup by both clientId and loanId (existing functionality)
        entry = await storage.getMasterSheetByClientAndLoan(clientId as string, loanId as string);
      } else {
        // Lookup by just loanId (new functionality for Hospicase)
        entry = await storage.getMasterSheetByLoanId(loanId as string);
      }
      
      if (!entry) {
        return res.status(404).json({ message: "No matching Master Sheet entry found" });
      }

      await logAuditEvent(req.user!, "view", "master_sheet", entry.id, `Looked up entry for Client ID: ${clientId}, Loan ID: ${loanId}`, getClientIP(req));

      res.json(entry);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Template download route - must come before the :id route to avoid conflict
  app.get("/api/master-sheet/template", authenticate, authorizePermission(PERMISSIONS.MASTER_SHEET_CREATE), async (req: AuthRequest, res) => {
    try {
      console.log("Template download request received from user:", req.user?.email);
      
      // Template data with empty fields for user to fill
      const templateData = [
        {
          "State": "",
          "Branch Name": "",
          "Client Id": "",
          "Loan Id": "",
          "Client Name": "",
          "Spouse name": "",
          "CenterId": "",
          "Centre Name": "",
          "Client age": "",
          "Date of Birth": "",
          "Loan Amount": "",
          "Loan Name": "",
          "Disbursed Date": "",
          "Fund name": "",
          "Loan purpose": ""
        }
      ];
      
      const worksheet = XLSX.utils.json_to_sheet(templateData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Master Sheet Template");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", "attachment; filename=\"master_sheet_template.xlsx\"");
      res.send(buffer);
      
      await logAuditEvent(req.user, "download", "master_sheet", undefined, "Downloaded Master Sheet template", getClientIP(req));
    } catch (error) {
      console.error("Template download error:", error);
      res.status(500).json({ message: "Template download failed", error: String(error) });
    }
  });

  app.get("/api/master-sheet/:id", authenticate, authorizePermission(PERMISSIONS.MASTER_SHEET_VIEW), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const entry = await storage.getMasterSheetEntry(id);
      
      if (!entry) {
        return res.status(404).json({ message: "Entry not found" });
      }

      res.json(entry);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/master-sheet", authenticate, authorizePermission(PERMISSIONS.MASTER_SHEET_CREATE), async (req: AuthRequest, res) => {
    try {
      const validatedData = insertMasterSheetSchema.parse(req.body);
      const entry = await storage.createMasterSheetEntry(validatedData);
      
      await logAuditEvent(req.user!, "create", "master_sheet", entry.id.toString(), `Created master sheet entry: ${entry.clientName}`, getClientIP(req));

      res.status(201).json(entry);
    } catch (error) {
      console.error("Master sheet creation error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/master-sheet/:id", authenticate, authorizePermission(PERMISSIONS.MASTER_SHEET_EDIT), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertMasterSheetSchema.parse(req.body);
      
      const entry = await storage.getMasterSheetEntry(id);
      if (!entry) {
        return res.status(404).json({ message: "Entry not found" });
      }

      const updatedEntry = await storage.updateMasterSheetEntry(id, validatedData);
      
      await logAuditEvent(req.user!, "update", "master_sheet", entry.id.toString(), `Updated master sheet entry: ${entry.clientName}`, getClientIP(req));

      res.json(updatedEntry);
    } catch (error) {
      console.error("Master sheet update error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/master-sheet/:id", authenticate, authorizePermission(PERMISSIONS.MASTER_SHEET_DELETE), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const entry = await storage.getMasterSheetEntry(id);
      
      if (!entry) {
        return res.status(404).json({ message: "Entry not found" });
      }

      const deleted = await storage.deleteMasterSheetEntry(id);
      
      if (deleted) {
        await logAuditEvent(req.user!, "delete", "master_sheet", entry.id.toString(), "Deleted master sheet entry", getClientIP(req));
        res.json({ message: "Entry deleted successfully" });
      } else {
        res.status(404).json({ message: "Entry not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Master Sheet import/export
  app.post("/api/master-sheet/import", authenticate, authorizePermission(PERMISSIONS.MASTER_SHEET_IMPORT), upload.single("file"), async (req: AuthRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const skipDuplicates = req.body.skipDuplicates === 'true';
      const validateData = req.body.validateData === 'true';

      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      let successCount = 0;
      let errorCount = 0;
      let skippedCount = 0;

      for (const row of data) {
        try {
          // Map Excel column names to database fields
          const rowData = row as any;
          const mappedData = {
            state: rowData["State"] || "",
            branchName: rowData["Branch Name"] || "",
            clientId: rowData["Client Id"] || "",
            loanId: rowData["Loan Id"] || "",
            clientName: rowData["Client Name"] || "",
            spouseName: rowData["Spouse name"] || "",
            centerId: rowData["CenterId"] || "",
            centreName: rowData["Centre Name"] || "",
            clientAge: rowData["Client age"] ? parseInt(rowData["Client age"]) : null,
            dateOfBirth: rowData["Date of Birth"] ? new Date(rowData["Date of Birth"]) : null,
            loanAmount: rowData["Loan Amount"] ? parseFloat(rowData["Loan Amount"]) : null,
            loanName: rowData["Loan Name"] || "",
            disbursedDate: rowData["Disbursed Date"] ? new Date(rowData["Disbursed Date"]) : null,
            fundName: rowData["Fund name"] || "",
            loanPurpose: rowData["Loan purpose"] || "",
          };

          if (validateData) {
            insertMasterSheetSchema.parse(mappedData);
          }

          // Check for duplicates if skipDuplicates is enabled
          if (skipDuplicates && mappedData.clientId && mappedData.loanId) {
            const existingEntries = await storage.getMasterSheetEntries({
              search: mappedData.clientId
            });
            const duplicate = existingEntries.find(entry => 
              entry.clientId === mappedData.clientId && entry.loanId === mappedData.loanId
            );
            
            if (duplicate) {
              skippedCount++;
              continue;
            }
          }

          await storage.createMasterSheetEntry(mappedData);
          successCount++;
        } catch (error) {
          console.error("Row processing error:", error);
          errorCount++;
        }
      }

      await storage.createImportLog({
        userId: req.user!.id,
        userEmail: req.user!.email,
        module: "master_sheet",
        fileName: req.file.originalname,
        recordCount: data.length,
        successCount,
        errorCount,
      });

      await logAuditEvent(req.user!, "import", "master_sheet", undefined, `Imported ${successCount} entries, skipped ${skippedCount} duplicates`, getClientIP(req));

      res.json({ 
        success: true,
        imported: successCount,
        skipped: skippedCount,
        errors: errorCount,
        total: data.length 
      });
    } catch (error) {
      console.error("Import error:", error);
      res.status(500).json({ success: false, error: "Import failed" });
    }
  });

  // Test route for debugging
  app.get("/api/test-template", (req, res) => {
    res.json({ message: "Test route working" });
  });

  // Test xlsx generation without auth
  app.get("/api/test-xlsx", async (req, res) => {
    try {
      console.log("Testing XLSX generation");
      const data = [{ name: "Test", value: "123" }];
      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Test");
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", "attachment; filename=\"test.xlsx\"");
      res.send(buffer);
    } catch (error) {
      console.error("XLSX test error:", error);
      res.status(500).json({ error: String(error) });
    }
  });

  // Working export endpoints that replicate the successful test pattern
  app.get("/api/test-export", authenticate, async (req: AuthRequest, res) => {
    try {
      console.log("Testing real data export...");
      
      // Get real data from database
      const entries = await storage.getMasterSheetEntries({});
      console.log(`Found ${entries.length} master sheet entries`);
      
      // Create simple data structure for export
      const exportData = entries.map(entry => ({
        id: entry.id,
        state: entry.state,
        clientName: entry.clientName,
        clientId: entry.clientId,
        loanId: entry.loanId,
        branchName: entry.branchName,
        createdAt: entry.createdAt
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Test Export");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", "attachment; filename=\"test-export.xlsx\"");
      res.send(buffer);
      
    } catch (error) {
      console.error("Test export error:", error);
      res.status(500).json({ message: "Test export failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Working master sheet export with proper columns
  app.get("/api/master-sheet-export", authenticate, async (req: AuthRequest, res) => {
    try {
      console.log("Master Sheet export...");
      
      const entries = await storage.getMasterSheetEntries({});
      console.log(`Found ${entries.length} master sheet entries`);
      
      // Format data with proper Master Sheet column headers
      const exportData = entries.map(entry => ({
        'ID': entry.id,
        'State': entry.state || '',
        'Branch Name': entry.branchName || '',
        'Client ID': entry.clientId || '',
        'Loan ID': entry.loanId || '',
        'Client Name': entry.clientName || '',
        'Spouse Name': entry.spouseName || '',
        'Center ID': entry.centerId || '',
        'Centre Name': entry.centreName || '',
        'Client Age': entry.clientAge || '',
        'Date of Birth': entry.dateOfBirth || '',
        'Loan Amount': entry.loanAmount || '',
        'Loan Name': entry.loanName || '',
        'Disbursed Date': entry.disbursedDate || '',
        'Fund Name': entry.fundName || '',
        'Loan Purpose': entry.loanPurpose || '',
        'Created At': entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : ''
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Master Sheet");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="master-sheet-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Master sheet export error:", error);
      res.status(500).json({ message: "Export failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Working hospicase export with proper columns
  app.get("/api/hospicase-export", authenticate, async (req: AuthRequest, res) => {
    try {
      console.log("Hospicase export...");
      
      const claims = await storage.getHospicaseClaims({});
      console.log(`Found ${claims.length} hospicase claims`);
      
      // Format data with proper Hospicase column headers
      const exportData = claims.map(claim => ({
        'ID': claim.id,
        'Claim ID': claim.claimId || '',
        'Name': claim.name || '',
        'Insurer Name': claim.insurerName || '',
        'State': claim.state || '',
        'Branch': claim.branch || '',
        'Client ID': claim.clientId || '',
        'Loan ID': claim.loanId || '',
        'Client Name': claim.clientName || '',
        'Center Name': claim.centarName || '',
        'Name of Insured Person': claim.nameOfInsuredPerson || '',
        'Client Spouse': claim.clientSpouse || '',
        'Spouse Name': claim.spouseName || '',
        'Claim Amount': claim.claimAmount || '',
        'Days': claim.days || '',
        'Days Hospitalized': claim.daysHospitalized || '',
        'Bucket': claim.bucket || '',
        'Policy Number': claim.policyNumber || '',
        'Claim Status': claim.claimStatus || '',
        'Rec Date': claim.recDate ? new Date(claim.recDate).toLocaleDateString() : '',
        'Date of Admission': claim.dateOfAdmission ? new Date(claim.dateOfAdmission).toLocaleDateString() : '',
        'Date of Discharge': claim.dateOfDischarge ? new Date(claim.dateOfDischarge).toLocaleDateString() : '',
        'Policy Start Date': claim.policyStartDate ? new Date(claim.policyStartDate).toLocaleDateString() : '',
        'NEFT Date': claim.neftDate ? new Date(claim.neftDate).toLocaleDateString() : '',
        'NEFT Amount': claim.neftAmount || '',
        'Created At': claim.createdAt ? new Date(claim.createdAt).toLocaleDateString() : ''
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Hospicase Claims");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="hospicase-claims-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Hospicase export error:", error);
      res.status(500).json({ message: "Export failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Working life insurance export with proper columns
  app.get("/api/life-insurance-export", authenticate, async (req: AuthRequest, res) => {
    try {
      console.log("Life Insurance export...");
      
      const policies = await storage.getLifeInsurancePolicies({});
      console.log(`Found ${policies.length} life insurance policies`);
      
      // Format data with proper Life Insurance column headers
      const exportData = policies.map(policy => ({
        'ID': policy.id,
        'Sr No': policy.srNo || '',
        'Doc Received Date': policy.docReceivedDate || '',
        'Insurer Name': policy.insurerName || '',
        'Reco/Non-Reco': policy.recoNonReco || '',
        'State': policy.state || '',
        'Branch': policy.branch || '',
        'Client ID': policy.clientId || '',
        'Loan ID': policy.loanId || '',
        'Client Name': policy.clientName || '',
        'Husband Name': policy.husbandName || '',
        'Centre Name': policy.centreName || '',
        'Center ID': policy.centerId || '',
        'Deceased Person': policy.deceasedPerson || '',
        'Deceased Person Name': policy.deceasedPersonName || '',
        'Age': policy.age || '',
        'Death Date': policy.deathDate || '',
        'Cause of Death': policy.causeOfDeath || '',
        'Loan Amount': policy.loanAmount || '',
        'POS at Time of Death': policy.posAtTimeOfDeath || '',
        'Loan Name': policy.loanName || '',
        'Client Insured Amount': policy.clientInsuredAmt || '',
        'Claim Amount': policy.claimAmount || '',
        'Claim Status': policy.claimStatus || '',
        'Days': policy.days || '',
        'ICL Created Date': policy.iclCreatedDate || '',
        'Claim Sent Date': policy.claimSentDate || '',
        'Cheque Sent Date': policy.chequeSentDate || '',
        'NEFT Date': policy.neftDate || '',
        'Insurance Loan Closed Date': policy.insuranceLoanClosedDate || '',
        'Client NEFT Date': policy.clientNeftDate || '',
        'Created At': policy.createdAt ? new Date(policy.createdAt).toLocaleDateString() : ''
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Life Insurance Policies");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="life-insurance-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Life insurance export error:", error);
      res.status(500).json({ message: "Export failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Working Master Sheet Export (replicating test pattern)
  app.get("/api/master-sheet/export-working", authenticate, authorizePermission(PERMISSIONS.MASTER_SHEET_EXPORT), async (req: AuthRequest, res) => {
    try {
      console.log("Working Master Sheet export started...");
      
      // Use the exact same pattern that worked in test export
      const entries = await storage.getMasterSheetEntries({});
      console.log(`Found ${entries.length} master sheet entries`);
      
      // Use the exact same data mapping that worked
      const exportData = entries.map(entry => ({
        id: entry.id,
        state: entry.state,
        clientName: entry.clientName,
        clientId: entry.clientId,
        loanId: entry.loanId,
        branchName: entry.branchName,
        centerId: entry.centerId,
        centreName: entry.centreName,
        loanAmount: entry.loanAmount,
        loanName: entry.loanName,
        fundName: entry.fundName,
        loanPurpose: entry.loanPurpose,
        spouseName: entry.spouseName,
        createdAt: entry.createdAt
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Master Sheet");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="master-sheet-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Working Master Sheet export error:", error);
      res.status(500).json({ message: "Export failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });



  app.get("/api/master-sheet/export", authenticate, async (req: AuthRequest, res) => {
    try {
      console.log("Master Sheet export started...");
      
      // Use EXACT same pattern as working test export
      const entries = await storage.getMasterSheetEntries({});
      console.log(`Found ${entries.length} master sheet entries`);
      
      // Use same data mapping as working test
      const exportData = entries.map(entry => ({
        id: entry.id,
        state: entry.state,
        clientName: entry.clientName,
        clientId: entry.clientId,
        loanId: entry.loanId,
        branchName: entry.branchName,
        centerId: entry.centerId,
        centreName: entry.centreName,
        loanAmount: entry.loanAmount,
        loanName: entry.loanName,
        fundName: entry.fundName,
        loanPurpose: entry.loanPurpose,
        spouseName: entry.spouseName,
        createdAt: entry.createdAt
      }));
      
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Master Sheet");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="master-sheet-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Master Sheet export error:", error);
      res.status(500).json({ message: "Export failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // User management routes
  // Get all users (admin only)
  app.get("/api/users", authenticate, authorizePermission(PERMISSIONS.USER_VIEW), async (req: AuthRequest, res) => {
    try {
      const { search, role, status } = req.query;
      
      const filters: any = {};
      if (search) filters.search = search;
      if (role && role !== "all") filters.role = role;
      if (status && status !== "all") filters.status = status;
      
      const users = await storage.getUsers(filters);
      
      // Remove password from response
      const safeUsers = users.map(({ password, ...user }) => user);
      
      res.json(safeUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get user by ID (admin only)
  app.get("/api/users/:id", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
    try {
      const userId = parseInt(req.params.id);
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Remove password from response
      const { password, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Create user (admin only)
  app.post("/api/users", authenticate, authorizePermission(PERMISSIONS.USER_CREATE), async (req: AuthRequest, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(400).json({ 
          message: "Email address is already registered",
          error: "DUPLICATE_EMAIL" 
        });
      }
      
      // Hash password before storing
      const hashedPassword = await bcrypt.hash(validatedData.password, 10);
      
      const newUser = await storage.createUser({
        ...validatedData,
        password: hashedPassword,
      });
      
      // Log audit event
      await logAuditEvent(
        req.user!,
        "CREATE",
        "Users",
        newUser.id.toString(),
        `Created user: ${newUser.name} (${newUser.email})`,
        getClientIP(req)
      );
      
      // Remove password from response
      const { password, ...safeUser } = newUser;
      res.status(201).json(safeUser);
    } catch (error) {
      console.error("Error creating user:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Update user (admin only)
  app.put("/api/users/:id", authenticate, authorizePermission(PERMISSIONS.USER_EDIT), async (req: AuthRequest, res) => {
    try {
      const userId = parseInt(req.params.id);
      const validatedData = insertUserSchema.partial().parse(req.body);
      
      // Check if user exists
      const existingUser = await storage.getUser(userId);
      if (!existingUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check if email is being changed and already exists
      if (validatedData.email && validatedData.email !== existingUser.email) {
        const userWithEmail = await storage.getUserByEmail(validatedData.email);
        if (userWithEmail) {
          return res.status(400).json({ message: "User with this email already exists" });
        }
      }
      
      const updatedUser = await storage.updateUser(userId, validatedData);
      
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Log audit event
      await logAuditEvent(
        req.user!,
        "UPDATE",
        "Users",
        updatedUser.id.toString(),
        `Updated user: ${updatedUser.name} (${updatedUser.email})`,
        getClientIP(req)
      );
      
      // Remove password from response
      const { password, ...safeUser } = updatedUser;
      res.json(safeUser);
    } catch (error) {
      console.error("Error updating user:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Delete user (admin only)
  app.delete("/api/users/:id", authenticate, authorizePermission(PERMISSIONS.USER_DELETE), async (req: AuthRequest, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Prevent admin from deleting themselves
      if (userId === req.user?.id) {
        return res.status(400).json({ message: "You cannot delete your own account" });
      }
      
      // Check if user exists
      const existingUser = await storage.getUser(userId);
      if (!existingUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const deleted = await storage.deleteUser(userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Log audit event
      await logAuditEvent(
        req.user!,
        "DELETE",
        "Users",
        userId.toString(),
        `Deleted user: ${existingUser.name} (${existingUser.email})`,
        getClientIP(req)
      );
      
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/audit-logs", authenticate, authorize(["admin", "auditor"]), async (req: AuthRequest, res) => {
    try {
      const filters = {
        userEmail: req.query.userEmail as string,
        action: req.query.action as string,
        module: req.query.module as string,
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
      };

      const logs = await storage.getAuditLogs(filters);
      
      await logAuditEvent(req.user!, "view", "audit", undefined, "Viewed audit logs", getClientIP(req));

      res.json(logs);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/audit-logs/export", authenticate, authorize(["admin", "auditor"]), async (req: AuthRequest, res) => {
    try {
      const filters = {
        userEmail: req.query.userEmail as string,
        action: req.query.action as string,
        module: req.query.module as string,
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
      };

      const logs = await storage.getAuditLogs(filters);
      
      const worksheet = XLSX.utils.json_to_sheet(logs);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Audit Logs");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      
      await logAuditEvent(req.user!, "export", "audit", undefined, `Exported ${logs.length} audit logs`, getClientIP(req));

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Audit logs export error:", error);
      res.status(500).json({ message: "Export failed", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
