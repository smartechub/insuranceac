import type { Express } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcrypt";
import multer from "multer";
import * as XLSX from "xlsx";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { authenticate, authorize, generateToken, AuthRequest } from "./middleware/auth";
import { sendPolicyUpdateEmail, sendClaimUpdateEmail } from "./services/email";
import { logAuditEvent, getClientIP } from "./services/audit";
import { 
  loginSchema, 
  insertUserSchema,
  insertLifeInsuranceSchema,
  updateLifeInsuranceSchema,
  insertHospicaseSchema,
  updateHospicaseSchema
} from "@shared/schema";
import { z } from "zod";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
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
  app.get("/api/life-insurance", authenticate, async (req: AuthRequest, res) => {
    try {
      const filters = {
        status: req.query.status as string,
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

  app.get("/api/life-insurance/:id", authenticate, async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const policy = await storage.getLifeInsurancePolicy(id);
      
      if (!policy) {
        return res.status(404).json({ message: "Policy not found" });
      }

      await logAuditEvent(req.user!, "view", "life_insurance", policy.policyId, "Viewed policy details", getClientIP(req));

      res.json(policy);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/life-insurance", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
    try {
      const policyData = insertLifeInsuranceSchema.parse(req.body);
      const policy = await storage.createLifeInsurancePolicy(policyData);
      
      await logAuditEvent(req.user!, "create", "life_insurance", policy.policyId, "Created new policy", getClientIP(req));

      res.status(201).json(policy);
    } catch (error) {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.put("/api/life-insurance/:id", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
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
        existingPolicy.policyId, 
        `Updated policy: ${JSON.stringify(policyData)}`, 
        getClientIP(req)
      );

      res.json(updatedPolicy);
    } catch (error) {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.delete("/api/life-insurance/:id", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const policy = await storage.getLifeInsurancePolicy(id);
      
      if (!policy) {
        return res.status(404).json({ message: "Policy not found" });
      }

      const deleted = await storage.deleteLifeInsurancePolicy(id);
      
      if (deleted) {
        await logAuditEvent(req.user!, "delete", "life_insurance", policy.policyId, "Deleted policy", getClientIP(req));
        res.json({ message: "Policy deleted successfully" });
      } else {
        res.status(404).json({ message: "Policy not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Life Insurance import/export
  app.post("/api/life-insurance/import", authenticate, authorize(["admin"]), upload.single("file"), async (req: AuthRequest, res) => {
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

      // Map CSV columns to database schema
      const mapRowToSchema = (row: any) => {
        return {
          docReceivedDate: row["Doc Received Date"] ? new Date(row["Doc Received Date"]) : null,
          insurerName: row["Insurer Name"],
          recoNonReco: row["Reco/Non-Reco"],
          state: row["State"],
          branch: row["Branch"],
          clientId: row["Client ID"],
          loanId: row["Loan ID"],
          covidVishwasLoanId: row["Covid Vishwas Loan ID"],
          centerId: row["Center ID"],
          insuranceLoanId: row["Insurance Loan ID"],
          clientName: row["Client Name"],
          husbandName: row["Husband Name"],
          centreName: row["Centre Name"],
          deceasedPerson: row["Deceased Person"],
          deceasedPersonName: row["Deceased Person Name"],
          age: row["Age"] ? parseInt(row["Age"]) : null,
          deathDate: row["Death Date"] ? new Date(row["Death Date"]) : null,
          causeOfDeath: row["Cause of Death"],
          loanAmount: row["Loan Amount"] ? parseFloat(row["Loan Amount"]) : null,
          loanName: row["Loan Name"],
          fundSource: row["Fund Source"],
          loanDisbursementDate: row["Loan Disbursement Date"] ? new Date(row["Loan Disbursement Date"]) : null,
          loanPurpose: row["Loan Purpose"],
          posAtTimeOfDeath: row["POS at Time of Death"] ? parseFloat(row["POS at Time of Death"]) : null,
          clientInsuredAmt: row["Client Insured Amount"] ? parseFloat(row["Client Insured Amount"]) : null,
          claimAmount: row["Claim Amount"] ? parseFloat(row["Claim Amount"]) : null,
          iclCreatedDate: row["ICL Created Date"] ? new Date(row["ICL Created Date"]) : null,
          days: row["Days"] ? parseInt(row["Days"]) : null,
          bucket: row["Bucket"],
          kyc: row["KYC"],
          bankPassbook: row["Bank Passbook"],
          claimSentDate: row["Claim Sent Date"] ? new Date(row["Claim Sent Date"]) : null,
          coi: row["COI"],
          beneficiaryName: row["Beneficiary Name"],
          bankName: row["Bank Name"],
          bankAccountNo: row["Bank Account No"],
          ifscCode: row["IFSC Code"],
          chequeNeft: row["Cheque/NEFT"],
          chequeSentDate: row["Cheque Sent Date"] ? new Date(row["Cheque Sent Date"]) : null,
          neftDate: row["NEFT Date"] ? new Date(row["NEFT Date"]) : null,
          iclStatus: row["ICL Status"],
          insuranceLoanClosedDate: row["Insurance Loan Closed Date"] ? new Date(row["Insurance Loan Closed Date"]) : null,
          claimStatus: row["Claim Status"] || "pending",
          remark1: row["Remark1"],
          remark2: row["Remark2"],
          remark3: row["Remark3"],
          clientNeftDate: row["Client NEFT Date"] ? new Date(row["Client NEFT Date"]) : null,
          revisedPaymentLightClient: row["Revised Payment Light Client"],
          me: row["ME"],
          amountMissMatchCovidVishwas: row["Amount Miss Match Covid Vishwas"],
          finfluxBranch: row["Finflux Branch"],
          loanStatus: row["Loan Status"],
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



  app.get("/api/life-insurance/export", authenticate, async (req: AuthRequest, res) => {
    try {
      const filters = {
        status: req.query.status as string,
        state: req.query.state as string,
        branch: req.query.branch as string,
        search: req.query.search as string,
      };

      const policies = await storage.getLifeInsurancePolicies(filters);
      
      const worksheet = XLSX.utils.json_to_sheet(policies);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Life Insurance Policies");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      
      await logAuditEvent(req.user!, "export", "life_insurance", undefined, `Exported ${policies.length} policies`, getClientIP(req));

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="life-insurance-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      res.status(500).json({ message: "Export failed" });
    }
  });

  // Hospicase routes
  app.get("/api/hospicase", authenticate, async (req: AuthRequest, res) => {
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

  app.get("/api/hospicase/:id", authenticate, async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const claim = await storage.getHospicaseClaim(id);
      
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }

      await logAuditEvent(req.user!, "view", "hospicase", claim.claimId, "Viewed claim details", getClientIP(req));

      res.json(claim);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/hospicase", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
    try {
      const claimData = insertHospicaseSchema.parse(req.body);
      const claim = await storage.createHospicaseClaim(claimData);
      
      await logAuditEvent(req.user!, "create", "hospicase", claim.claimId, "Created new claim", getClientIP(req));

      res.status(201).json(claim);
    } catch (error) {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.put("/api/hospicase/:id", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const claimData = updateHospicaseSchema.parse(req.body);
      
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
        getClientIP(req)
      );

      res.json(updatedClaim);
    } catch (error) {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.delete("/api/hospicase/:id", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const claim = await storage.getHospicaseClaim(id);
      
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }

      const deleted = await storage.deleteHospicaseClaim(id);
      
      if (deleted) {
        await logAuditEvent(req.user!, "delete", "hospicase", claim.claimId, "Deleted claim", getClientIP(req));
        res.json({ message: "Claim deleted successfully" });
      } else {
        res.status(404).json({ message: "Claim not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Hospicase import/export
  app.post("/api/hospicase/import", authenticate, authorize(["admin"]), upload.single("file"), async (req: AuthRequest, res) => {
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

      // Map CSV columns to database schema
      const mapRowToSchema = (row: any) => {
        return {
          insurerName: row["Insurer Name"],
          recDate: row["Rec Date"] ? new Date(row["Rec Date"]) : null,
          days: row["Days"] ? parseInt(row["Days"]) : null,
          bucket: row["Bucket"],
          state: row["State"],
          branch: row["Branch"],
          clientId: row["Client ID"],
          loanId: row["Loan ID"],
          centarName: row["Centar Name"],
          clientName: row["Client Name"],
          nameOfInsuredPerson: row["Name of Insured Person"],
          clientSpouse: row["Client - Spouse"],
          spouseName: row["Spouse Name"],
          dateOfAdmission: row["Date of Admission"] ? new Date(row["Date of Admission"]) : null,
          dateOfDischarge: row["Date of Discharge"] ? new Date(row["Date of Discharge"]) : null,
          daysHospitalized: row["Days Hospitalized"] ? parseInt(row["Days Hospitalized"]) : null,
          claimAmount: row["Claim Amount"] ? parseFloat(row["Claim Amount"]) : null,
          policyStartDate: row["Policy Start Date-Enrolment Date"] ? new Date(row["Policy Start Date-Enrolment Date"]) : null,
          policyNumber: row["Policy No"],
          claimStatus: row["Claim Status"] || "pending",
          instructionReferenceNumber: row["Instruction Reference Number"],
          customerReferenceNumber: row["Customer Reference Number"],
          neftDate: row["NEFT Date"] ? new Date(row["NEFT Date"]) : null,
          neftAmount: row["Amount"] ? parseFloat(row["Amount"]) : null,
          requiredDocuments: row["Required Documents"],
          finalRemarks: row["Final remarks"],
          remark1: row["Remark1"],
          me: row["ME"],
          documentUp: row["Document UP"],
          docBunchAg2: row["DOC Bunch+AG2"],
          hn: row["hn"],
          name: row["Name"],
          loanStatus: row["Loan Status"],
          finfluxBranch: row["Finflux Branch"],
          remark: row["Remark"],
          newLoanStatus: row["New Loan Status"],
          moJustifiedDays: row["MO (Justified Days)"] ? parseInt(row["MO (Justified Days)"]) : null,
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



  app.get("/api/hospicase/export", authenticate, async (req: AuthRequest, res) => {
    try {
      const filters = {
        status: req.query.status as string,
        hospital: req.query.hospital as string,
        search: req.query.search as string,
      };

      const claims = await storage.getHospicaseClaims(filters);
      
      const worksheet = XLSX.utils.json_to_sheet(claims);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Hospicase Claims");
      
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      
      await logAuditEvent(req.user!, "export", "hospicase", undefined, `Exported ${claims.length} claims`, getClientIP(req));

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="hospicase-claims-${new Date().toISOString().split('T')[0]}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      res.status(500).json({ message: "Export failed" });
    }
  });

  // Audit logs routes
  // Get all users (admin only)
  app.get("/api/users", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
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
  app.post("/api/users", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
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
  app.put("/api/users/:id", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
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
  app.delete("/api/users/:id", authenticate, authorize(["admin"]), async (req: AuthRequest, res) => {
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
      res.status(500).json({ message: "Export failed" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
