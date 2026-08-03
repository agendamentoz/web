export type UserProfile = "admin" | "trainee" | "supervisor";

export interface User {
  id: string;
  email: string;
  name: string;
  profiles: UserProfile[];
  active?: boolean;
  nickname?: string;
  password?: string;
  userId?: string;
  organizationId?: string;
  createdAt?: string;
  updatedAt?: string;
}
