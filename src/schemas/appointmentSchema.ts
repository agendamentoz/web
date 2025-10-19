import { z } from "zod";
import { useTranslation } from "@/hooks/useTranslation";
import { parse } from "date-fns";

const getAllowedDays = (): number[] => {
  const allowedDaysEnv = import.meta.env.VITE_ALLOWED_DAYS || "1,2,3,4,5";
  return allowedDaysEnv.split(',').map((d: string) => parseInt(d.trim()));
};

export const createAppointmentSchema = () => {
  const { t } = useTranslation();
  const allowedDays = getAllowedDays();
  
  return z.object({
    roomId: z.string().min(1, t("calendar.validation.roomRequired")),
    userId: z.string().min(1, t("calendar.validation.userRequired")),
    date: z.string().optional(),
    dayOfWeek: z.number().min(0).max(6).optional(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, t("calendar.validation.timeInvalid")),
    recurrence: z.enum(["none", "weekly", "biweekly"]).default("none"),
    startDate: z.string().optional(),
    description: z.string().max(500, t("calendar.validation.descriptionMaxLength")).optional(),
  }).refine(
    (data) => {
      if (data.recurrence === "none") {
        return !!data.date;
      } else {
        return data.dayOfWeek !== undefined && !!data.startDate;
      }
    },
    {
      message: t("calendar.validation.dateOrDayRequired"),
      path: ["date"],
    }
  ).refine(
    (data) => {
      // Validate allowed days for recurring appointments
      if (data.recurrence !== "none" && data.dayOfWeek !== undefined) {
        return allowedDays.includes(data.dayOfWeek);
      }
      // Validate allowed days for single appointments
      if (data.recurrence === "none" && data.date) {
        const selectedDate = parse(data.date, 'yyyy-MM-dd', new Date());
        return allowedDays.includes(selectedDate.getDay());
      }
      return true;
    },
    {
      message: t("calendar.validation.dayNotAllowed"),
      path: ["date"],
    }
  );
};

export type AppointmentFormData = z.infer<ReturnType<typeof createAppointmentSchema>>;
