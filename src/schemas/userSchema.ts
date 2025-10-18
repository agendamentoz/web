import { z } from "zod";
import { useTranslation } from "@/hooks/useTranslation";

const ALLOWED_DOMAINS = import.meta.env.VITE_ALLOWED_EMAIL_DOMAINS
  ?.split(",")
  .map((d: string) => d.trim()) || ["@alunos.estacio.br", "@professor.estacio.br", "@estacio.br"];

export const createUserSchema = (isEditing: boolean = false) => {
  const { t } = useTranslation();
  
  return z.object({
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
    password: isEditing
      ? z.string().min(6, t("users.validation.passwordMinLength")).optional()
      : z.string().min(6, t("users.validation.passwordMinLength")),
    active: z.boolean().default(true),
  });
};

export type UserFormData = z.infer<ReturnType<typeof createUserSchema>>;
