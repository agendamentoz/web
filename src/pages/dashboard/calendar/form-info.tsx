import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";
import { useUserRole } from "@/hooks/useUserRole.ts";
import { AppointmentWithDetails } from "@/types/appointment";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Trash2 } from "lucide-react";

interface FormInfoProps {
  open: boolean;
  appointment: AppointmentWithDetails | null;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export default function FormInfo ({ open, appointment, onClose, onDelete }: FormInfoProps) {
  const { t } = useTranslation();
  const { isAdmin, id: userId } = useUserRole();

  const getEndTime = (startTime: string) => {
    const [hours, minutes] = startTime.split(":").map(Number);
    const endHours = hours + 1;
    return `${String(endHours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onClose}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("calendar.appointmentDetails")}</DialogTitle>
          <DialogDescription className="sr-only">{t("calendar.subtitle")}</DialogDescription>
        </DialogHeader>

        {appointment && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.room")}</p>
                <p className="text-lg">{appointment.roomDescription}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.user")}</p>
                <p className="text-lg">{appointment.userName}</p>
              </div>
            </div>

            {appointment.recurrence !== "none" && (
              <>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.recurrence")}</p>
                  <p className="text-lg">{t(`calendar.recurrence.${appointment.recurrence}`)}</p>
                </div>
                {appointment.startDate && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.startDate")}</p>
                    <p className="text-lg">
                      {format(new Date(appointment.startDate), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                  </div>
                )}
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {appointment.date && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.date")}</p>
                  <p className="text-lg">
                    {format(new Date(appointment.date), "dd/MM/yyyy", { locale: ptBR })}
                  </p>
                </div>
              )}

              <div>
                <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.time")}</p>
                <p className="text-lg">
                  {appointment.startTime} - {getEndTime(appointment.startTime)}
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-4 justify-end">
              {(isAdmin || appointment.userId === userId) && (
                <Button
                  variant="destructive"
                  onClick={() => {
                    if (appointment?.id) {
                      onDelete(appointment.id);
                    }
                    onClose();
                  }}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t("common.delete")}
                </Button>
              )}
              <Button
                variant="outline"
                onClick={onClose}
              >
                {t("common.close")}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
