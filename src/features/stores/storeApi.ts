export type Store = {
  id: string;
  name: string;
  roleCode: string;
  membershipId: string;
};
export type Permission = {
  code: string;
  label: string;
  staffDefault: boolean;
  managerDefault: boolean;
};
export type Access = {
  membershipId: string;
  roleCode: string;
  permissionCodes: string[];
  catalog: Permission[];
};
export type Member = {
  id: string;
  email: string;
  roleCode: string;
  permissionCodes: string[];
  version: number;
};
export type Invitation = Member & { status: string; expiresUtc: string };
export type Page<T> = { items: T[]; total: number };
export { apiRequest as storeApi } from "../../shared/api/client";
