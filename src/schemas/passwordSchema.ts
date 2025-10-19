import { z } from "zod";
import { useTranslation } from "@/hooks/useTranslation";

export const createPasswordSchema = () => {
  const { t } = useTranslation();

  return z.object({
    newPassword: z.string().min(6, t("users.validation.passwordMinLength")),
    confirmPassword: z.string().min(6, t("users.validation.passwordMinLength")),
  }).refine((data) => data.newPassword === data.confirmPassword, {
    message: t("users.validation.passwordMismatch"),
    path: ["confirmPassword"],
  });
};

export type PasswordFormData = z.infer<ReturnType<typeof createPasswordSchema>>;
