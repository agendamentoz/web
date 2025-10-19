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

export const createAccountSchema = () => {
  const { t } = useTranslation();

  return z.object({
    name: z
      .string()
      .min(2, t("users.validation.nameMinLength"))
      .max(100, t("users.validation.nameMaxLength")),
    nickname: z.string().max(20, t("users.validation.nicknameMaxLength")).optional(),
  });
};

export type PasswordFormData = z.infer<ReturnType<typeof createPasswordSchema>>;
export type AccountFormData = z.infer<ReturnType<typeof createAccountSchema>>;
