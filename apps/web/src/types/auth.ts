export type Role = "SUPER_ADMIN" | "BUSINESS_ADMIN" | "EMPLOYEE";

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  businessId?: string;
  businessName?: string;
}

