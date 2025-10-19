import { z } from "zod";
import { useTranslation } from "@/hooks/useTranslation";

export const createRoomSchema = () => {
  const { t } = useTranslation();
  
  return z.object({
    description: z
      .string()
      .min(1, t("rooms.validation.descriptionRequired"))
      .max(200, t("rooms.validation.descriptionMaxLength")),
    color: z
      .string()
      .regex(/^#[0-9A-F]{6}$/i, "Cor inválida")
      .default("#3b82f6"),
    textColor: z
      .string()
      .regex(/^#[0-9A-F]{6}$/i, "Cor inválida")
      .default("#ffffff"),
    active: z.boolean().default(true),
  });
};

export type RoomFormData = z.infer<ReturnType<typeof createRoomSchema>>;
