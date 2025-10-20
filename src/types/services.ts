import { Residence } from "./residence";
import { User, UserProfile } from "./user";
import { Room } from "./room";
import { Appointment, AppointmentWithDetails } from "./appointment";

export interface AuthService {
  login(email: string, password: string, remember: boolean): Promise<{ user: User; session: unknown }>;
  logout(): Promise<void>;
  getSession(): Promise<unknown>;
  getCurrentUser(): Promise<User>;
  onAuthStateChange(callback: (user: User) => void): { data: { subscription: { unsubscribe: () => void } } };
}

export interface ResidenceService {
  getResidences (preview?: boolean): Promise<Residence[]>;

  getResidence (id: string): Promise<Residence | null>;

  postResidence (data: Omit<Residence, "id" | "createdAt" | "updatedAt">): Promise<Residence>;

  putResidence (id: string, data: Partial<Residence>): Promise<Residence>;

  deleteResidence (id: string): Promise<void>;
}

export interface UserService {
  list(options?: { limit?: number; profile?: UserProfile }): Promise<User[]>;
  getById(id: string): Promise<User | null>;
  getByEmail(email: string): Promise<User | null>;
  create(data: Omit<User, "id" | "createdAt" | "updatedAt">): Promise<User>;
  update(id: string, data: Partial<User>): Promise<User>;
  addProfile(email: string, profile: UserProfile): Promise<User>;
  delete(id: string): Promise<void>;
}

export interface RoomService {
  list(options?: { limit?: number }): Promise<Room[]>;
  getById(id: string): Promise<Room | null>;
  create(data: Omit<Room, "id" | "createdAt" | "updatedAt">): Promise<Room>;
  update(id: string, data: Partial<Room>): Promise<Room>;
  delete(id: string): Promise<void>;
}

export interface AppointmentService {
  list(options?: { roomId?: string; userId?: string; date?: string }): Promise<Appointment[]>;
  listWithDetails(options?: { roomId?: string; userId?: string; date?: string }): Promise<AppointmentWithDetails[]>;
  getById(id: string): Promise<Appointment | null>;
  create(data: Omit<Appointment, "id" | "createdAt" | "updatedAt">): Promise<Appointment>;
  update(id: string, data: Partial<Appointment>): Promise<Appointment>;
  finish(id: string, endDate?: string): Promise<Appointment>;
  reactivate(id: string): Promise<Appointment>;
  delete(id: string): Promise<void>;
  checkCollision(appointment: Partial<Appointment>, excludeId?: string): Promise<boolean>;
  checkUserCollision(userId: string, startTime: string, date?: string, dayOfWeek?: number, excludeId?: string): Promise<boolean>;
  getAvailableTimeSlots(roomId: string, date: string): Promise<string[]>;
}
