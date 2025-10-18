import { z } from "zod";
import { useTranslation } from "@/hooks/useTranslation";

export const createAppointmentSchema = () => {
  const { t } = useTranslation();
  
  return z.object({
    roomId: z.string().min(1, t("calendar.validation.roomRequired")),
    userId: z.string().min(1, t("calendar.validation.userRequired")),
    date: z.string().optional(),
    dayOfWeek: z.number().min(0).max(6).optional(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, t("calendar.validation.timeInvalid")),
    recurrence: z.enum(["none", "weekly", "biweekly"]).default("none"),
  }).refine(
    (data) => {
      if (data.recurrence === "none") {
        return !!data.date;
      } else {
        return data.dayOfWeek !== undefined;
      }
    },
    {
      message: t("calendar.validation.dateOrDayRequired"),
      path: ["date"],
    }
  );
};

export type AppointmentFormData = z.infer<ReturnType<typeof createAppointmentSchema>>;
