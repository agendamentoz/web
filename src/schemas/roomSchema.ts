import { z } from "zod";
import { useTranslation } from "@/hooks/useTranslation";

export const createRoomSchema = () => {
  const { t } = useTranslation();
  
  return z.object({
    description: z
      .string()
      .min(1, t("rooms.validation.descriptionRequired"))
      .max(200, t("rooms.validation.descriptionMaxLength")),
    active: z.boolean().default(true),
  });
};

export type RoomFormData = z.infer<ReturnType<typeof createRoomSchema>>;
