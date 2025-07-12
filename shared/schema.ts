import { pgTable, text, serial, integer, boolean, timestamp, decimal, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("viewer"), // admin, viewer, auditor
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const lifeInsurancePolicies = pgTable("life_insurance_policies", {
  id: serial("id").primaryKey(),
  policyId: text("policy_id").notNull().unique(),
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email").notNull(),
  phone: text("phone"),
  address: text("address"),
  policyAmount: decimal("policy_amount", { precision: 12, scale: 2 }).notNull(),
  premium: decimal("premium", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"), // active, pending, expired, claimed
  state: text("state").notNull(),
  branch: text("branch").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const hospicaseClaims = pgTable("hospicase_claims", {
  id: serial("id").primaryKey(),
  claimId: text("claim_id").notNull().unique(),
  patientName: text("patient_name").notNull(),
  patientEmail: text("patient_email"),
  hospital: text("hospital").notNull(),
  treatment: text("treatment").notNull(),
  claimAmount: decimal("claim_amount", { precision: 12, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"), // pending, approved, settled, rejected
  admissionDate: timestamp("admission_date").notNull(),
  dischargeDate: timestamp("discharge_date"),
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
  policyId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHospicaseSchema = createInsertSchema(hospicaseClaims).omit({
  id: true,
  claimId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  timestamp: true,
});

export const insertImportLogSchema = createInsertSchema(importLogs).omit({
  id: true,
  timestamp: true,
});

// Update schemas
export const updateLifeInsuranceSchema = createInsertSchema(lifeInsurancePolicies).omit({
  id: true,
  policyId: true,
  createdAt: true,
  updatedAt: true,
}).partial();

export const updateHospicaseSchema = createInsertSchema(hospicaseClaims).omit({
  id: true,
  claimId: true,
  createdAt: true,
  updatedAt: true,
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
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type ImportLog = typeof importLogs.$inferSelect;
export type InsertImportLog = z.infer<typeof insertImportLogSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
