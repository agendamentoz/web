import { Residence } from "./residence";

export interface ResidenceService {
  getResidences (preview?: boolean): Promise<Residence[]>;

  getResidence (id: string): Promise<Residence | null>;

  postResidence (data: Omit<Residence, "id" | "createdAt" | "updatedAt">): Promise<Residence>;

  putResidence (id: string, data: Partial<Residence>): Promise<Residence>;

  deleteResidence (id: string): Promise<void>;
}
