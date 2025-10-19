import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/hooks/useTranslation";
import { useUserRole } from "@/hooks/useUserRole";
import { AppointmentWithDetails } from "@/types/appointment";
import { format, parse, isValid as isValidDate } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CheckCircle, Trash2, Undo } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getService } from "@/services";
import { AppointmentService } from "@/types/services";
import { toast } from "sonner";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

interface FormInfoProps {
  open: boolean;
  appointment: AppointmentWithDetails | null;
  onClose: () => void;
  onDelete: (id: string) => void;
  occurrenceDate?: string; // yyyy-MM-dd of the clicked event occurrence
}

export default function FormInfo ({ open, appointment, onClose, onDelete, occurrenceDate }: FormInfoProps) {
  const { t } = useTranslation();
  const { isAdmin, id: userId } = useUserRole();
  const appointmentService = getService("appointment") as AppointmentService;
  const queryClient = useQueryClient();

  // Suggested end date: use the clicked occurrence, fallback to today
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const suggestedISO = (occurrenceDate && occurrenceDate.trim() !== "") ? occurrenceDate : `${yyyy}-${mm}-${dd}`;
  const formattedSuggested = format(parse(suggestedISO, "yyyy-MM-dd", new Date()), "dd/MM/yyyy", { locale: ptBR });

  const form = useForm({
    defaultValues: {
      endDate: appointment?.endDate || suggestedISO
    }
  });

  const endDateInput = form.watch("endDate");

  useEffect(() => {
    form.setValue("endDate", appointment?.endDate || suggestedISO);
  }, [appointment?.endDate, suggestedISO, form]);

  const formattedEndDate = useMemo(() => {
    try {
      return format(parse(endDateInput, "yyyy-MM-dd", new Date()), "dd/MM/yyyy", { locale: ptBR });
    } catch {
      return endDateInput;
    }
  }, [endDateInput]);

  const getEndTime = (startTime: string) => {
    const [hours, minutes] = startTime.split(":").map(Number);
    const endHours = hours + 1;
    return `${String(endHours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  };

  const finishMutation = useMutation({
    mutationFn: ({ id, endDate }: { id: string; endDate?: string }) => appointmentService.finish(id, endDate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success(t("calendar.messages.finished"));
      onClose();
    },
    onError: (error: Error) => {
      console.error("Finish mutation error:", error);
      const context = appointment
        ? `${appointment.roomDescription ? `${appointment.roomDescription} - ` : ""}${formattedSuggested} ${appointment.startTime}`
        : formattedSuggested;
      toast.error(`${t("calendar.messages.error")} (${context})`);
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: (id: string) => appointmentService.reactivate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success(t("calendar.messages.reactivated"));
      onClose();
    },
    onError: (error: Error) => {
      console.error("Reactivate mutation error:", error);
      const context = appointment
        ? `${appointment.roomDescription ? `${appointment.roomDescription} - ` : ""}${formattedSuggested} ${appointment.startTime}`
        : formattedSuggested;
      toast.error(`${t("calendar.messages.error")} (${context})`);
    },
  });

  const titleISO = appointment ? (occurrenceDate || appointment.date) : undefined;
  const formattedTitleDate = useMemo(() => {
    if (!titleISO) return null;
    try {
      return format(parse(titleISO, "yyyy-MM-dd", new Date()), "dd/MM/yyyy", { locale: ptBR });
    } catch {
      return null;
    }
  }, [titleISO]);

  // Layout helpers: decide which date label/value to show and how to format it
  const hasRecurrence = appointment?.recurrence !== "none";
  const dateLabelKey = hasRecurrence ? "calendar.fields.startDate" : "calendar.fields.date";
  const displayedDateISO = hasRecurrence ? appointment?.startDate : appointment?.date;
  const formattedDisplayedDate = useMemo(() => {
    if (!displayedDateISO) return "-";
    try {
      return format(parse(displayedDateISO, "yyyy-MM-dd", new Date()), "dd/MM/yyyy", { locale: ptBR });
    } catch {
      return displayedDateISO;
    }
  }, [displayedDateISO]);

  return (
    <Dialog
      open={open}
      onOpenChange={onClose}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{formattedTitleDate ? `${t("calendar.appointment")} ${formattedTitleDate}` : t("calendar.appointmentDetails")}</DialogTitle>
          <DialogDescription className="sr-only">{t("calendar.subtitle")}</DialogDescription>
        </DialogHeader>

        {appointment && (
          <Tabs
            defaultValue="details"
            className="w-full bg-muted rounded-sm"
          >
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="details">{t("calendar.tabs.details")}</TabsTrigger>
              <TabsTrigger value="finalization">{t("calendar.tabs.finalization")}</TabsTrigger>
            </TabsList>

            <TabsContent value="details">
              <div className="space-y-4 px-3">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {appointment.recurrence !== "none" && (
                    <div className="sm:col-span-2">
                      <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.recurrence")}</p>
                      <p className="text-lg">{t(`calendar.recurrence.${appointment.recurrence}`)}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{t(dateLabelKey)}</p>
                    <p className="text-lg">{formattedDisplayedDate}</p>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.time")}</p>
                    <p className="text-lg">
                      {appointment.startTime} - {getEndTime(appointment.startTime)}
                    </p>
                  </div>
                </div>

                {appointment.description && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.description")}</p>
                    <p className="text-lg">{appointment.description}</p>
                  </div>
                )}

                <div className="flex gap-2 pt-4 pb-3 justify-end">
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
            </TabsContent>

            <TabsContent value="finalization">
              <Form {...form}>
                <div className="space-y-4 px-3">
                  <FormField
                    control={form.control}
                    name="endDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("calendar.fields.endDate")}</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            disabled={!!appointment.endDate}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex gap-2 pt-4 pb-3 justify-end">
                    {(isAdmin || appointment.userId === userId) && !appointment.endDate && (
                      <Button
                        variant="default"
                        onClick={() => {
                          if (!appointment?.id) return;
                          const parsed = parse(endDateInput.trim(), "yyyy-MM-dd", new Date());
                          if (!isValidDate(parsed)) {
                            toast.error(t("calendar.prompts.invalidDate"));
                            return;
                          }
                          finishMutation.mutate({ id: appointment.id, endDate: endDateInput.trim() });
                        }}
                        disabled={finishMutation.isPending}
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        {finishMutation.isPending ? t("common.finishing") : t("common.finish")}
                      </Button>
                    )}
                    {(isAdmin || appointment.userId === userId) && appointment.endDate && (
                      <Button
                        variant="default"
                        onClick={() => {
                          if (!appointment?.id) return;
                          reactivateMutation.mutate(appointment.id);
                        }}
                        disabled={reactivateMutation.isPending}
                      >
                        <Undo className="mr-2 h-4 w-4" />
                        {reactivateMutation.isPending ? t("common.reactivating") : t("common.reactivate")}
                      </Button>
                    )}
                  </div>
                </div>
              </Form>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
