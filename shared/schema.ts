import { pgTable, text, serial, integer, boolean, timestamp, decimal, uuid, date, varchar, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("viewer"), // admin, manager, data_entry, viewer, auditor
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const lifeInsurancePolicies = pgTable("life_insurance_policies", {
  id: serial("id").primaryKey(),
  srNo: integer("sr_no"),
  docReceivedDate: date("doc_received_date"),
  insurerName: text("insurer_name"),
  recoNonReco: text("reco_non_reco"),
  state: text("state"),
  branch: text("branch"),
  clientId: text("client_id"),
  loanId: text("loan_id"),
  covidVishwasLoanId: text("covid_vishwas_loan_id"),
  centerId: text("center_id"),
  insuranceLoanId: text("insurance_loan_id"),
  clientName: text("client_name"),
  husbandName: text("husband_name"),
  centreName: text("centre_name"),
  deceasedPerson: text("deceased_person"),
  deceasedPersonName: text("deceased_person_name"),
  age: integer("age"),
  deathDate: date("death_date"),
  causeOfDeath: text("cause_of_death"),
  loanAmount: decimal("loan_amount", { precision: 15, scale: 2 }),
  loanName: text("loan_name"),
  fundSource: text("fund_source"),
  loanDisbursementDate: date("loan_disbursement_date"),
  loanPurpose: text("loan_purpose"),
  posAtTimeOfDeath: decimal("pos_at_time_of_death", { precision: 15, scale: 2 }),
  clientInsuredAmt: decimal("client_insured_amt", { precision: 15, scale: 2 }),
  claimAmount: decimal("claim_amount", { precision: 15, scale: 2 }),
  iclCreatedDate: date("icl_created_date"),
  days: integer("days"),
  bucket: text("bucket"),
  kyc: text("kyc"),
  bankPassbook: text("bank_passbook"),
  claimSentDate: date("claim_sent_date"),
  coi: text("coi"),
  beneficiaryName: text("beneficiary_name"),
  bankName: text("bank_name"),
  bankAccountNo: text("bank_account_no"),
  ifscCode: text("ifsc_code"),
  chequeNeft: text("cheque_neft"),
  chequeSentDate: date("cheque_sent_date"),
  neftDate: date("neft_date"),
  iclStatus: text("icl_status"),
  insuranceLoanClosedDate: date("insurance_loan_closed_date"),
  claimStatus: text("claim_status").default("pending"),
  remark1: text("remark1"),
  remark2: text("remark2"),
  remark3: text("remark3"),
  clientNeftDate: date("client_neft_date"),
  revisedPaymentLightClient: text("revised_payment_light_client"),
  me: text("me"),
  amountMissMatchCovidVishwas: text("amount_miss_match_covid_vishwas"),
  finfluxBranch: text("finflux_branch"),
  loanStatus: text("loan_status"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const masterSheetEntries = pgTable("master_sheet_entries", {
  id: serial("id").primaryKey(),
  state: text("state"),
  branchName: text("branch_name"),
  clientId: text("client_id"),
  loanId: text("loan_id"),
  clientName: text("client_name"),
  spouseName: text("spouse_name"),
  centerId: text("center_id"),
  centreName: text("centre_name"),
  clientAge: integer("client_age"),
  dateOfBirth: date("date_of_birth"),
  loanAmount: decimal("loan_amount", { precision: 15, scale: 2 }),
  loanName: text("loan_name"),
  disbursedDate: date("disbursed_date"),
  fundName: text("fund_name"),
  loanPurpose: text("loan_purpose"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const hospicaseClaims = pgTable("hospicase_claims", {
  id: serial("id").primaryKey(),
  claimId: text("claim_id").notNull().unique(),
  insurerName: text("insurer_name"),
  recDate: timestamp("rec_date"),
  days: integer("days"),
  bucket: text("bucket"),
  state: text("state"),
  branch: text("branch"),
  clientId: text("client_id"),
  loanId: text("loan_id"),
  centarName: text("centar_name"),
  clientName: text("client_name"),
  nameOfInsuredPerson: text("name_of_insured_person"),
  clientSpouse: text("client_spouse"),
  spouseName: text("spouse_name"),
  dateOfAdmission: timestamp("date_of_admission"),
  dateOfDischarge: timestamp("date_of_discharge"),
  daysHospitalized: integer("days_hospitalized"),
  claimAmount: text("claim_amount"),
  policyStartDate: timestamp("policy_start_date"),
  policyNumber: text("policy_number"),
  claimStatus: text("claim_status").default("pending"),
  instructionReferenceNumber: text("instruction_reference_number"),
  customerReferenceNumber: text("customer_reference_number"),
  neftDate: timestamp("neft_date"),
  neftAmount: decimal("neft_amount", { precision: 15, scale: 2 }),
  requiredDocuments: text("required_documents"),
  finalRemarks: text("final_remarks"),
  remark1: text("remark1"),
  me: text("me"),
  documentUp: text("document_up"),
  docBunchAg2: text("doc_bunch_ag2"),
  hn: text("hn"),
  name: text("name"),
  loanStatus: text("loan_status"),
  finfluxBranch: text("finflux_branch"),
  remark: text("remark"),
  newLoanStatus: text("new_loan_status"),
  moJustifiedDays: integer("mo_justified_days"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  userEmail: text("user_email").notNull(),
  userRole: text("user_role").notNull(),
  action: text("action").notNull(), // login, view, edit, delete, import, export
  module: text("module").notNull(), // life_insurance, hospicase, audit
  recordId: text("record_id"),
  details: text("details"),
  ipAddress: text("ip_address"),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const importLogs = pgTable("import_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  userEmail: text("user_email").notNull(),
  module: text("module").notNull(),
  fileName: text("file_name").notNull(),
  recordCount: integer("record_count").notNull(),
  successCount: integer("success_count").notNull(),
  errorCount: integer("error_count").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLifeInsuranceSchema = createInsertSchema(lifeInsurancePolicies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  docReceivedDate: z.coerce.date().optional().nullable(),
  deathDate: z.coerce.date().optional().nullable(),
  loanDisbursementDate: z.coerce.date().optional().nullable(),
  iclCreatedDate: z.coerce.date().optional().nullable(),
  claimSentDate: z.coerce.date().optional().nullable(),
  chequeSentDate: z.coerce.date().optional().nullable(),
  neftDate: z.coerce.date().optional().nullable(),
  insuranceLoanClosedDate: z.coerce.date().optional().nullable(),
  clientNeftDate: z.coerce.date().optional().nullable(),
  // Handle numeric fields that come from Excel
  age: z.coerce.number().optional().nullable(),
  loanAmount: z.coerce.number().optional().nullable(),
  posAtTimeOfDeath: z.coerce.number().optional().nullable(),
  clientInsuredAmt: z.coerce.number().optional().nullable(),
  claimAmount: z.coerce.number().optional().nullable(),
  days: z.coerce.number().optional().nullable(),
  // Handle text fields that might be numbers in Excel
  clientId: z.coerce.string().optional().nullable(),
  loanId: z.coerce.string().optional().nullable(),
  covidVishwasLoanId: z.coerce.string().optional().nullable(),
  centerId: z.coerce.string().optional().nullable(),
  insuranceLoanId: z.coerce.string().optional().nullable(),
  bankAccountNo: z.coerce.string().optional().nullable(),
  revisedPaymentLightClient: z.coerce.string().optional().nullable(),
  amountMissMatchCovidVishwas: z.coerce.string().optional().nullable(),
}).partial();

export const insertHospicaseSchema = createInsertSchema(hospicaseClaims).omit({
  id: true,
  claimId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  recDate: z.coerce.date().optional().nullable(),
  dateOfAdmission: z.coerce.date().optional().nullable(),
  dateOfDischarge: z.coerce.date().optional().nullable(),
  policyStartDate: z.coerce.date().optional().nullable(),
  neftDate: z.coerce.date().optional().nullable(),
  // Handle numeric fields that might come from forms
  claimAmount: z.coerce.string().optional().nullable(),
  days: z.coerce.number().optional().nullable(),
  daysHospitalized: z.coerce.number().optional().nullable(),
  neftAmount: z.coerce.number().optional().nullable(),
  moJustifiedDays: z.coerce.number().optional().nullable(),
  // Handle ID fields as strings
  clientId: z.coerce.string().optional().nullable(),
  loanId: z.coerce.string().optional().nullable(),
}).partial();

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  timestamp: true,
});

export const insertMasterSheetSchema = createInsertSchema(masterSheetEntries).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  dateOfBirth: z.coerce.date().optional().nullable(),
  disbursedDate: z.coerce.date().optional().nullable(),
  // Handle numeric fields that come from Excel
  clientAge: z.coerce.number().optional().nullable(),
  loanAmount: z.coerce.number().optional().nullable(),
  // Handle text fields that might be numbers in Excel
  clientId: z.coerce.string().optional().nullable(),
  loanId: z.coerce.string().optional().nullable(),
  centerId: z.coerce.string().optional().nullable(),
}).partial();

export const insertImportLogSchema = createInsertSchema(importLogs).omit({
  id: true,
  timestamp: true,
});

// Update schemas
export const updateLifeInsuranceSchema = createInsertSchema(lifeInsurancePolicies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  docReceivedDate: z.coerce.date().optional().nullable(),
  deathDate: z.coerce.date().optional().nullable(),
  loanDisbursementDate: z.coerce.date().optional().nullable(),
  iclCreatedDate: z.coerce.date().optional().nullable(),
  claimSentDate: z.coerce.date().optional().nullable(),
  chequeSentDate: z.coerce.date().optional().nullable(),
  neftDate: z.coerce.date().optional().nullable(),
  insuranceLoanClosedDate: z.coerce.date().optional().nullable(),
  clientNeftDate: z.coerce.date().optional().nullable(),
  // Handle numeric fields that come from Excel
  age: z.coerce.number().optional().nullable(),
  loanAmount: z.coerce.number().optional().nullable(),
  posAtTimeOfDeath: z.coerce.number().optional().nullable(),
  clientInsuredAmt: z.coerce.number().optional().nullable(),
  claimAmount: z.coerce.number().optional().nullable(),
  days: z.coerce.number().optional().nullable(),
  // Handle text fields that might be numbers in Excel
  clientId: z.coerce.string().optional().nullable(),
  loanId: z.coerce.string().optional().nullable(),
  covidVishwasLoanId: z.coerce.string().optional().nullable(),
  centerId: z.coerce.string().optional().nullable(),
  insuranceLoanId: z.coerce.string().optional().nullable(),
  bankAccountNo: z.coerce.string().optional().nullable(),
  revisedPaymentLightClient: z.coerce.string().optional().nullable(),
  amountMissMatchCovidVishwas: z.coerce.string().optional().nullable(),
}).partial();

export const updateHospicaseSchema = createInsertSchema(hospicaseClaims).omit({
  id: true,
  claimId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  recDate: z.coerce.date().optional().nullable(),
  dateOfAdmission: z.coerce.date().optional().nullable(),
  dateOfDischarge: z.coerce.date().optional().nullable(),
  policyStartDate: z.coerce.date().optional().nullable(),
  neftDate: z.coerce.date().optional().nullable(),
}).partial();

// Login schema
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type LifeInsurancePolicy = typeof lifeInsurancePolicies.$inferSelect;
export type InsertLifeInsurance = z.infer<typeof insertLifeInsuranceSchema>;
export type UpdateLifeInsurance = z.infer<typeof updateLifeInsuranceSchema>;
export type HospicaseClaim = typeof hospicaseClaims.$inferSelect;
export type InsertHospicase = z.infer<typeof insertHospicaseSchema>;
export type UpdateHospicase = z.infer<typeof updateHospicaseSchema>;
export type MasterSheetEntry = typeof masterSheetEntries.$inferSelect;
export type InsertMasterSheet = z.infer<typeof insertMasterSheetSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type ImportLog = typeof importLogs.$inferSelect;
export type InsertImportLog = z.infer<typeof insertImportLogSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
