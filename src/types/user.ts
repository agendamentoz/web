export type UserProfile = "admin" | "trainee" | "supervisor";

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  active: boolean;
  profiles: UserProfile[];
  user_id?: string;
  nickname?: string;
  createdAt: string;
  updatedAt: string;
}
