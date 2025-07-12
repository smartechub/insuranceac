export const ROLES = {
  ADMIN: "admin",
  VIEWER: "viewer",
  AUDITOR: "auditor",
} as const;

export const POLICY_STATUSES = {
  ACTIVE: "active",
  PENDING: "pending",
  EXPIRED: "expired",
  CLAIMED: "claimed",
} as const;

export const CLAIM_STATUSES = {
  PENDING: "pending",
  APPROVED: "approved",
  SETTLED: "settled",
  REJECTED: "rejected",
} as const;

export const AUDIT_ACTIONS = {
  LOGIN: "login",
  VIEW: "view",
  EDIT: "edit",
  DELETE: "delete",
  IMPORT: "import",
  EXPORT: "export",
  CREATE: "create",
} as const;

export const STATES = [
  { value: "NY", label: "New York" },
  { value: "CA", label: "California" },
  { value: "TX", label: "Texas" },
  { value: "FL", label: "Florida" },
  { value: "IL", label: "Illinois" },
  { value: "PA", label: "Pennsylvania" },
  { value: "OH", label: "Ohio" },
  { value: "GA", label: "Georgia" },
  { value: "MI", label: "Michigan" },
  { value: "NC", label: "North Carolina" },
];

export const BRANCHES = [
  { value: "main", label: "Main Branch" },
  { value: "north", label: "North Branch" },
  { value: "south", label: "South Branch" },
  { value: "east", label: "East Branch" },
  { value: "west", label: "West Branch" },
];

export const HOSPITALS = [
  { value: "general", label: "General Hospital" },
  { value: "mercy", label: "Mercy Medical Center" },
  { value: "saint", label: "Saint Mary's Hospital" },
  { value: "city", label: "City Hospital" },
  { value: "regional", label: "Regional Medical Center" },
];
