import { z } from "zod";
import { useTranslation } from "@/hooks/useTranslation";

const ALLOWED_DOMAINS = (import.meta.env.VITE_ALLOWED_EMAIL_DOMAINS || "")
  .split(",")
  .map((domain: string) => domain.trim())
  .filter((domain: string) => domain.length > 0);

export const createUserSchema = (isEditing: boolean = false) => {
  const { t } = useTranslation();
  
  const baseSchema = z.object({
    name: z
      .string()
      .min(2, t("users.validation.nameMinLength"))
      .max(100, t("users.validation.nameMaxLength")),
    email: z
      .string()
      .email(t("users.validation.emailInvalid"))
      .refine(
        (email) => ALLOWED_DOMAINS.some((domain) => email.endsWith(domain)),
        t("users.validation.emailDomain")
      ),
    active: z.boolean().default(true),
    supervisorId: z.union([z.string().uuid(), z.literal("")]).refine((val) => val !== "", t("trainees.validation.supervisorRequired") || "Supervisor is required"),
    nickname: z.string().max(50, t("users.validation.nicknameMaxLength")).optional(),
  });

  if (isEditing) {
  return baseSchema.extend({
  password: z.string().optional().refine((val) => !val || val.length >= 6, {
    message: t("users.validation.passwordMinLength"),
    }),
      confirmPassword: z.string().optional(),
    });
  }

  return baseSchema.extend({
    password: z.string().min(6, t("users.validation.passwordMinLength")),
    confirmPassword: z.string().min(6, t("users.validation.passwordMinLength")),
  }).refine((data) => data.password === data.confirmPassword, {
    message: t("users.validation.passwordMismatch"),
    path: ["confirmPassword"],
  });
};

export type UserFormData = z.infer<ReturnType<typeof createUserSchema>>;
