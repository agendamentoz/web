export type UserProfile = "admin" | "trainee" | "supervisor";

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  active: boolean;
  profiles: UserProfile[];
  createdAt: string;
  updatedAt: string;
}
