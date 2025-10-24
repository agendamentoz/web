import { z } from "zod";
import { useTranslation } from "@/hooks/useTranslation";

export const updatePasswordSchema = () => {
  const { t } = useTranslation();

  return z.object({
    newPassword: z.string().min(6, t("users.validation.passwordMinLength")),
    confirmPassword: z.string().min(6, t("users.validation.passwordMinLength")),
  }).refine((data) => data.newPassword === data.confirmPassword, {
    message: t("users.validation.passwordMismatch"),
    path: ["confirmPassword"],
  });
};

export const updateAccountSchema = () => {
const { t } = useTranslation();

return z.object({
nickname: z.string().min(1, t("users.validation.nicknameRequired")).max(20, t("users.validation.nicknameMaxLength")),
});
};

export type PasswordFormData = z.infer<ReturnType<typeof updatePasswordSchema>>;
export type AccountFormData = z.infer<ReturnType<typeof updateAccountSchema>>;
