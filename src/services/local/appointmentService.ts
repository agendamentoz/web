import { Appointment, AppointmentWithDetails } from "@/types/appointment";
import { roomService } from "./roomService";
import { userService } from "./userService";
import { format, addDays, startOfWeek, parse } from "date-fns";

const STORAGE_KEY = "appointments";

const WORKING_HOURS_START = import.meta.env.VITE_WORKING_HOURS_START || "10:00";
const WORKING_HOURS_END = import.meta.env.VITE_WORKING_HOURS_END || "20:00";

export const appointmentService = {
  async list(): Promise<Appointment[]> {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  },

  async listWithDetails(): Promise<AppointmentWithDetails[]> {
    const appointments = await this.list();
    const rooms = await roomService.list();
    const users = await userService.list();
    
    return appointments.map((apt) => ({
      ...apt,
      roomDescription: rooms.find((r) => r.id === apt.roomId)?.description,
      userName: users.find((u) => u.id === apt.userId)?.name,
    }));
  },

  async getById(id: string): Promise<Appointment | null> {
    const appointments = await this.list();
    return appointments.find((a) => a.id === id) || null;
  },

  async create(data: Omit<Appointment, "id" | "createdAt" | "updatedAt">): Promise<Appointment> {
    // Validate room collision
    const hasRoomCollision = await this.checkCollision(
      data.roomId,
      data.date,
      data.dayOfWeek,
      data.startTime,
      data.recurrence,
      data.startDate
    );
    
    if (hasRoomCollision) {
      throw new Error("Time slot already booked for this room");
    }
    
    // Validate user collision (user can't have two appointments at the same time)
    const hasUserCollision = await this.checkUserCollision(
      data.userId,
      data.date,
      data.dayOfWeek,
      data.startTime,
      data.recurrence,
      data.startDate
    );
    
    if (hasUserCollision) {
      throw new Error("User already has an appointment at this time");
    }
    
    const appointments = await this.list();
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

  async delete(id: string): Promise<void> {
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

  async checkCollision(
    roomId: string,
    date: string | undefined,
    dayOfWeek: number | undefined,
    startTime: string,
    recurrence: string,
    startDate: string | undefined,
    excludeId?: string
  ): Promise<boolean> {
    const appointments = await this.list();
    const [startHour, startMin] = startTime.split(":").map(Number);
    const endHour = startHour + 1;
    const endMin = startMin;
    
    for (const apt of appointments) {
      if (excludeId && apt.id === excludeId) continue;
      if (apt.roomId !== roomId) continue;
      
      // Check if appointments overlap
      const [aptStartHour, aptStartMin] = apt.startTime.split(":").map(Number);
      const aptEndHour = aptStartHour + 1;
      const aptEndMin = aptStartMin;
      
      // Same date (non-recurring vs non-recurring)
      if (recurrence === "none" && apt.recurrence === "none" && apt.date === date) {
        if (this.timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
          return true;
        }
      }
      
      // Same day of week (recurring vs recurring)
      if (recurrence !== "none" && apt.recurrence !== "none" && apt.dayOfWeek === dayOfWeek) {
        if (this.timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
          return true;
        }
      }
      
      // Non-recurring appointment conflicts with recurring
      if (recurrence === "none" && apt.recurrence !== "none" && date && apt.startDate && apt.dayOfWeek !== undefined) {
        const appointmentDate = parse(date, 'yyyy-MM-dd', new Date());
        const recurringStartDate = parse(apt.startDate, 'yyyy-MM-dd', new Date());
        
        // Check if the non-recurring date is on or after the recurring start date
        // and if it falls on the same day of week as the recurring appointment
        if (appointmentDate >= recurringStartDate && appointmentDate.getDay() === apt.dayOfWeek) {
          if (this.timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
            return true;
          }
        }
      }
      
      // Recurring appointment conflicts with non-recurring
      if (recurrence !== "none" && apt.recurrence === "none" && apt.date && startDate && dayOfWeek !== undefined) {
        const existingDate = parse(apt.date, 'yyyy-MM-dd', new Date());
        const newRecurringStartDate = parse(startDate, 'yyyy-MM-dd', new Date());
        
        // Check if the existing non-recurring date is on or after the new recurring start date
        // and if it falls on the same day of week as the new recurring appointment
        if (existingDate >= newRecurringStartDate && existingDate.getDay() === dayOfWeek) {
          if (this.timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
            return true;
          }
        }
      }
    }
    
    return false;
  },

  async checkUserCollision(
    userId: string,
    date: string | undefined,
    dayOfWeek: number | undefined,
    startTime: string,
    recurrence: string,
    startDate: string | undefined,
    excludeId?: string
  ): Promise<boolean> {
    const appointments = await this.list();
    const [startHour, startMin] = startTime.split(":").map(Number);
    const endHour = startHour + 1;
    const endMin = startMin;
    
    for (const apt of appointments) {
      if (excludeId && apt.id === excludeId) continue;
      if (apt.userId !== userId) continue; // Check same user instead of same room
      
      // Check if appointments overlap
      const [aptStartHour, aptStartMin] = apt.startTime.split(":").map(Number);
      const aptEndHour = aptStartHour + 1;
      const aptEndMin = aptStartMin;
      
      // Same date (non-recurring vs non-recurring)
      if (recurrence === "none" && apt.recurrence === "none" && apt.date === date) {
        if (this.timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
          return true;
        }
      }
      
      // Same day of week (recurring vs recurring)
      if (recurrence !== "none" && apt.recurrence !== "none" && apt.dayOfWeek === dayOfWeek) {
        if (this.timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
          return true;
        }
      }
      
      // Non-recurring appointment conflicts with recurring
      if (recurrence === "none" && apt.recurrence !== "none" && date && apt.startDate && apt.dayOfWeek !== undefined) {
        const appointmentDate = parse(date, 'yyyy-MM-dd', new Date());
        const recurringStartDate = parse(apt.startDate, 'yyyy-MM-dd', new Date());
        
        if (appointmentDate >= recurringStartDate && appointmentDate.getDay() === apt.dayOfWeek) {
          if (this.timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
            return true;
          }
        }
      }
      
      // Recurring appointment conflicts with non-recurring
      if (recurrence !== "none" && apt.recurrence === "none" && apt.date && startDate && dayOfWeek !== undefined) {
        const existingDate = parse(apt.date, 'yyyy-MM-dd', new Date());
        const newRecurringStartDate = parse(startDate, 'yyyy-MM-dd', new Date());
        
        if (existingDate >= newRecurringStartDate && existingDate.getDay() === dayOfWeek) {
          if (this.timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
            return true;
          }
        }
      }
    }
    
    return false;
  },

  timesOverlap(
    start1H: number, start1M: number, end1H: number, end1M: number,
    start2H: number, start2M: number, end2H: number, end2M: number
  ): boolean {
    const start1 = start1H * 60 + start1M;
    const end1 = end1H * 60 + end1M;
    const start2 = start2H * 60 + start2M;
    const end2 = end2H * 60 + end2M;
    
    return start1 < end2 && end1 > start2;
  },

  getAvailableTimeSlots(): string[] {
    const [startH, startM] = WORKING_HOURS_START.split(":").map(Number);
    const [endH, endM] = WORKING_HOURS_END.split(":").map(Number);
    
    const slots: string[] = [];
    let currentH = startH;
    let currentM = startM;
    
    while (currentH < endH || (currentH === endH && currentM < endM)) {
      slots.push(`${String(currentH).padStart(2, "0")}:${String(currentM).padStart(2, "0")}`);
      
      currentM += 30;
      if (currentM >= 60) {
        currentM = 0;
        currentH += 1;
      }
    }
    
    return slots;
  },
};
