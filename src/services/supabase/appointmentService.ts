import { connect } from "@/integrations/supabase/client";
import {
  validateAppointment,
  checkRoomCollision,
  checkUserCollision,
  getAvailableTimeSlots
} from "@/services/support/appointment";
import { Appointment, AppointmentWithDetails } from "@/types/appointment";
import { Room } from "@/types/room";
import { AppointmentService } from "@/types/services.ts";
import { User } from "@/types/user";

export const appointmentService: AppointmentService = {
  async list (): Promise<Appointment[]> {
    const { data, error } = await connect()
      .from("appointments")
      .select("*")
      .order("created_at", { ascending: false });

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
    endDate: apt.end_date || undefined,
    description: apt.description || undefined,
    createdAt: apt.created_at,
      updatedAt: apt.updated_at,
    }));
  },

  async listWithDetails (): Promise<AppointmentWithDetails[]> {
    const { data, error } = await connect()
      .from("appointments")
      .select(`
        *,
        rooms:room_id (description),
        users:user_id (name, nickname)
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching appointments with details:", error);
      throw new Error("Failed to fetch appointments");
    }

    return (data || []).map(apt => {
      const user = apt.users as User
      return {
        id: apt.id,
        roomId: apt.room_id,
        userId: apt.user_id,
        date: apt.date || undefined,
        dayOfWeek: apt.day_of_week ?? undefined,
        startTime: apt.start_time,
        recurrence: apt.recurrence as "none" | "weekly" | "biweekly",
        startDate: apt.start_date || undefined,
        endDate: apt.end_date || undefined,
        description: apt.description || undefined,
        createdAt: apt.created_at,
        updatedAt: apt.updated_at,
        roomDescription: (apt.rooms as Room)?.description,
        userName: user?.nickname || user?.name,
      }
    });
  },

  async getById (id: string): Promise<Appointment | null> {
    const { data, error } = await connect()
      .from("appointments")
      .select("*")
      .eq("id", id)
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
      endDate: data.end_date || undefined,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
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

    const { data: newAppointment, error } = await connect()
    .from("appointments")
    .insert({
    room_id: data.roomId,
    user_id: data.userId,
    date: data.date || null,
    day_of_week: data.dayOfWeek ?? null,
    start_time: data.startTime,
    recurrence: data.recurrence,
    start_date: data.startDate || null,
    end_date: data.endDate || null,
      description: data.description || null,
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
    endDate: newAppointment.end_date || undefined,
    description: newAppointment.description || undefined,
    createdAt: newAppointment.created_at,
      updatedAt: newAppointment.updated_at,
    };
  },

  async delete (id: string): Promise<void> {
    let error: unknown;
    try {
      const response = await connect()
        .from("appointments")
        .delete()
        .eq("id", id);
      error = response.error;
    } catch (error) {
      console.error("Error deleting appointment:", error);
      throw new Error("Failed to delete appointment");
    }

    if (error) {
      console.error("Error deleting appointment:", error);
      throw new Error("Internar error deleting appointment");
    }
  },

  async finish(id: string, endDate?: string): Promise<Appointment> {
    // Ensure we store a plain date (yyyy-MM-dd) in local timezone without UTC shifts
    const todayLocal = new Date();
    const yyyy = todayLocal.getFullYear();
    const mm = String(todayLocal.getMonth() + 1).padStart(2, "0");
    const dd = String(todayLocal.getDate()).padStart(2, "0");
    const endDateToSave = endDate && endDate.trim() !== "" ? endDate : `${yyyy}-${mm}-${dd}`;

    const { data: updatedAppointment, error } = await connect()
      .from("appointments")
      .update({
        end_date: endDateToSave,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error finishing appointment:", error);
      throw new Error("Failed to finish appointment");
    }

    return {
      id: updatedAppointment.id,
      roomId: updatedAppointment.room_id,
      userId: updatedAppointment.user_id,
      date: updatedAppointment.date || undefined,
      dayOfWeek: updatedAppointment.day_of_week ?? undefined,
      startTime: updatedAppointment.start_time,
      recurrence: updatedAppointment.recurrence as "none" | "weekly" | "biweekly",
      startDate: updatedAppointment.start_date || undefined,
      endDate: updatedAppointment.end_date || undefined,
      createdAt: updatedAppointment.created_at,
      updatedAt: updatedAppointment.updated_at,
    };
  },

  async reactivate(id: string): Promise<Appointment> {
    const { data: updatedAppointment, error } = await connect()
      .from("appointments")
      .update({
        end_date: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error reactivating appointment:", error);
      throw new Error("Failed to reactivate appointment");
    }

    return {
      id: updatedAppointment.id,
      roomId: updatedAppointment.room_id,
      userId: updatedAppointment.user_id,
      date: updatedAppointment.date || undefined,
      dayOfWeek: updatedAppointment.day_of_week ?? undefined,
      startTime: updatedAppointment.start_time,
      recurrence: updatedAppointment.recurrence as "none" | "weekly" | "biweekly",
      startDate: updatedAppointment.start_date || undefined,
      endDate: updatedAppointment.end_date || undefined,
      createdAt: updatedAppointment.created_at,
      updatedAt: updatedAppointment.updated_at,
    };
  },

  getAvailableTimeSlots: getAvailableTimeSlots,
};
