import { Appointment } from "@/types/appointment";
import { parse } from "date-fns";

export async function validateAppointment(
  data: Omit<Appointment, "id" | "createdAt" | "updatedAt">,
  checkRoomCollision: (data: Omit<Appointment, "id" | "createdAt" | "updatedAt">) => Promise<boolean>,
  checkUserCollision: (data: Omit<Appointment, "id" | "createdAt" | "updatedAt">) => Promise<boolean>
) {
  const hasRoomCollision = await checkRoomCollision(data);

  if (hasRoomCollision) {
    throw new Error("Time slot already booked for this room");
  }

  // Validate user collision
  const hasUserCollision = await checkUserCollision(data);

  if (hasUserCollision) {
    throw new Error("User already has an appointment at this time");
  }
}

function checkAppointmentCollision(
  appointments: Appointment[],
  data: Omit<Appointment, "id" | "createdAt" | "updatedAt">,
  filterFn: (apt: Appointment) => boolean
): boolean {
  const { date, dayOfWeek, startTime, recurrence, startDate } = data;
  const [startHour, startMin] = startTime.split(":").map(Number);
  const endHour = startHour + 1;
  const endMin = startMin;

  for (const apt of appointments) {
    if (!filterFn(apt)) continue;

    const [aptStartHour, aptStartMin] = apt.startTime.split(":").map(Number);
    const aptEndHour = aptStartHour + 1;
    const aptEndMin = aptStartMin;

    // Same date (non-recurring vs non-recurring)
    if (recurrence === "none" && apt.recurrence === "none" && apt.date === date) {
      if (timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
        return true;
      }
    }

    // Same day of week (recurring vs recurring)
    if (recurrence !== "none" && apt.recurrence !== "none" && apt.dayOfWeek === dayOfWeek) {
      if (timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
        return true;
      }
    }

    // Non-recurring appointment conflicts with recurring
    if (recurrence === "none" && apt.recurrence !== "none" && date && apt.startDate && apt.dayOfWeek !== undefined) {
      const appointmentDate = parse(date, "yyyy-MM-dd", new Date());
      const recurringStartDate = parse(apt.startDate, "yyyy-MM-dd", new Date());

      if (appointmentDate >= recurringStartDate && appointmentDate.getDay() === apt.dayOfWeek) {
        if (timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
          return true;
        }
      }
    }

    // Recurring appointment conflicts with non-recurring
    if (recurrence !== "none" && apt.recurrence === "none" && apt.date && startDate && dayOfWeek !== undefined) {
      const existingDate = parse(apt.date, "yyyy-MM-dd", new Date());
      const newRecurringStartDate = parse(startDate, "yyyy-MM-dd", new Date());

      if (existingDate >= newRecurringStartDate && existingDate.getDay() === dayOfWeek) {
        if (timesOverlap(startHour, startMin, endHour, endMin, aptStartHour, aptStartMin, aptEndHour, aptEndMin)) {
          return true;
        }
      }
    }
  }

  return false;
}

export async function checkRoomCollision(
  appointments: Appointment[],
  data: Omit<Appointment, "id" | "createdAt" | "updatedAt">
): Promise<boolean> {
  return checkAppointmentCollision(appointments, data, (apt) => apt.roomId === data.roomId);
}

export async function checkUserCollision(
  appointments: Appointment[],
  data: Omit<Appointment, "id" | "createdAt" | "updatedAt">
): Promise<boolean> {
  return checkAppointmentCollision(appointments, data, (apt) => apt.userId === data.userId);
}

export function timesOverlap(
  start1H: number, start1M: number, end1H: number, end1M: number,
  start2H: number, start2M: number, end2H: number, end2M: number
): boolean {
  const start1 = start1H * 60 + start1M;
  const end1 = end1H * 60 + end1M;
  const start2 = start2H * 60 + start2M;
  const end2 = end2H * 60 + end2M;

  return start1 < end2 && end1 > start2;
}

export function getAvailableTimeSlots(): string[] {
  const WORKING_HOURS_START = import.meta.env.VITE_WORKING_HOURS_START || "10:00";
  const WORKING_HOURS_END = import.meta.env.VITE_WORKING_HOURS_END || "20:00";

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
}