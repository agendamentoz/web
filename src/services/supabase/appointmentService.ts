import { supabase } from "@/integrations/supabase/client";
import { Appointment, AppointmentWithDetails } from "@/types/appointment";
import { format, parse } from "date-fns";

const WORKING_HOURS_START = import.meta.env.VITE_WORKING_HOURS_START || "10:00";
const WORKING_HOURS_END = import.meta.env.VITE_WORKING_HOURS_END || "20:00";

export const appointmentService = {
  async list(): Promise<Appointment[]> {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error("Error fetching appointments:", error);
      throw new Error("Failed to fetch appointments");
    }
    
    return (data || []).map(apt => ({
      id: apt.id,
      roomId: apt.room_id,
      userId: apt.user_id,
      date: apt.date || undefined,
      dayOfWeek: apt.day_of_week ?? undefined,
      startTime: apt.start_time,
      recurrence: apt.recurrence as "none" | "weekly" | "biweekly",
      startDate: apt.start_date || undefined,
      createdAt: apt.created_at,
      updatedAt: apt.updated_at,
    }));
  },

  async listWithDetails(): Promise<AppointmentWithDetails[]> {
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        rooms:room_id (description),
        users:user_id (name)
      `)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error("Error fetching appointments with details:", error);
      throw new Error("Failed to fetch appointments");
    }
    
    return (data || []).map(apt => ({
      id: apt.id,
      roomId: apt.room_id,
      userId: apt.user_id,
      date: apt.date || undefined,
      dayOfWeek: apt.day_of_week ?? undefined,
      startTime: apt.start_time,
      recurrence: apt.recurrence as "none" | "weekly" | "biweekly",
      startDate: apt.start_date || undefined,
      createdAt: apt.created_at,
      updatedAt: apt.updated_at,
      roomDescription: (apt.rooms as any)?.description,
      userName: (apt.users as any)?.name,
    }));
  },

  async getById(id: string): Promise<Appointment | null> {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    
    if (error) {
      console.error("Error fetching appointment:", error);
      throw new Error("Failed to fetch appointment");
    }
    
    if (!data) return null;
    
    return {
      id: data.id,
      roomId: data.room_id,
      userId: data.user_id,
      date: data.date || undefined,
      dayOfWeek: data.day_of_week ?? undefined,
      startTime: data.start_time,
      recurrence: data.recurrence as "none" | "weekly" | "biweekly",
      startDate: data.start_date || undefined,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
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
    
    // Validate user collision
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
    
    const { data: newAppointment, error } = await supabase
      .from('appointments')
      .insert({
        room_id: data.roomId,
        user_id: data.userId,
        date: data.date || null,
        day_of_week: data.dayOfWeek ?? null,
        start_time: data.startTime,
        recurrence: data.recurrence,
        start_date: data.startDate || null,
      })
      .select()
      .single();
    
    if (error) {
      console.error("Error creating appointment:", error);
      throw new Error("Failed to create appointment");
    }
    
    return {
      id: newAppointment.id,
      roomId: newAppointment.room_id,
      userId: newAppointment.user_id,
      date: newAppointment.date || undefined,
      dayOfWeek: newAppointment.day_of_week ?? undefined,
      startTime: newAppointment.start_time,
      recurrence: newAppointment.recurrence as "none" | "weekly" | "biweekly",
      startDate: newAppointment.start_date || undefined,
      createdAt: newAppointment.created_at,
      updatedAt: newAppointment.updated_at,
    };
  },

  async delete(id: string): Promise<void> {
    try {
      console.log("AppointmentService.delete called with ID:", id);
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', id);
      
      if (error) {
        console.error("Error deleting appointment:", error);
        throw new Error("Failed to delete appointment");
      }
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
      if (apt.userId !== userId) continue;
      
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
