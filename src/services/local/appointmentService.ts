import { Appointment, AppointmentWithDetails } from "@/types/appointment";
import { roomService } from "./roomService";
import { userService } from "./userService";
import {
  validateAppointment,
  checkRoomCollision,
  checkUserCollision,
  getAvailableTimeSlots
} from "@/services/support/appointment";

const STORAGE_KEY = "appointments";

export const appointmentService = {
  async list (): Promise<Appointment[]> {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  },

  async listWithDetails (): Promise<AppointmentWithDetails[]> {
    const appointments = await this.list();
    const rooms = await roomService.list();
    const users = await userService.list();

    return appointments.map((apt) => ({
      ...apt,
      roomDescription: rooms.find((r) => r.id === apt.roomId)?.description,
      userName: users.find((u) => u.id === apt.userId)?.name,
    }));
  },

  async getById (id: string): Promise<Appointment | null> {
    const appointments = await this.list();
    return appointments.find((a) => a.id === id) || null;
  },

  async create (data: Omit<Appointment, "id" | "createdAt" | "updatedAt">): Promise<Appointment> {
    // Get all appointments for validation
    const appointments = await this.list();

    // Validate collisions
    await validateAppointment(
      data,
      async (data) => checkRoomCollision(appointments, data),
      async (data) => checkUserCollision(appointments, data)
    );

    const newAppointment: Appointment = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    appointments.push(newAppointment);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
    return newAppointment;
  },

  async delete (id: string): Promise<void> {
    try {
      console.log("AppointmentService.delete called with ID:", id);
      const appointments = await this.list();
      console.log("Current appointments:", appointments);
      const filtered = appointments.filter((a) => a.id !== id);
      console.log("Filtered appointments:", filtered);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
      console.log("Appointment deleted successfully");
    } catch (error) {
      console.error("Error deleting appointment:", error);
      throw new Error("Failed to delete appointment");
    }
  },

  getAvailableTimeSlots: getAvailableTimeSlots,
};
