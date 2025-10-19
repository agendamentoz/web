export type RecurrenceType = "none" | "weekly" | "biweekly";

export interface Appointment {
  id: string;
  roomId: string;
  userId: string;
  date?: string; // ISO date for non-recurring
  dayOfWeek?: number; // 0-6 for recurring
  startTime: string; // HH:mm format
  recurrence: RecurrenceType;
  startDate?: string; // ISO date - start date for recurring appointments
  endDate?: string; // ISO date - end date for appointments
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentWithDetails extends Appointment {
  roomDescription?: string;
  userName?: string;
}
