import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTranslation } from "@/hooks/useTranslation";
import { getService } from "@/services";
import { AppointmentService, RoomService, UserService } from "@/types/services";
import { EventClickArg, EventInput } from "@fullcalendar/core";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addDays, addWeeks, endOfWeek, format, parse, startOfWeek } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Trash2, RefreshCw, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import FormAppointment from "./form-appointment";

export default function CalendarPage () {
  const appointmentService = getService("appointment") as AppointmentService;
  const roomService = getService("room") as RoomService;
  const userService = getService("user") as UserService;

  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<(typeof appointments)[0] | null>(null);
  const [openForm, setOpenForm] = useState<boolean>(false);

  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments"],
    queryFn: () => appointmentService.listWithDetails(),
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ["rooms"],
    queryFn: () => roomService.list(),
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: () => userService.list(),
  });


  const deleteMutation = useMutation({
    mutationFn: (id: string) => appointmentService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success(t("calendar.messages.deleted"));
      setDeleteId(null);
    },
    onError: (error: Error) => {
      console.error("Delete mutation error:", error);
      toast.error(t("calendar.messages.error"));
    },
  });


  const getEndTime = (startTime: string) => {
    const [hours, minutes] = startTime.split(":").map(Number);
    const endHours = hours + 1;
    return `${String(endHours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  };

  // Convert appointments to FullCalendar events
  const events: EventInput[] = useMemo(() => {
    const result: EventInput[] = [];
    const today = new Date();
    const weekStart = startOfWeek(today, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(today, { weekStartsOn: 1 });

    appointments.forEach((apt) => {
      if (apt.recurrence === "none" && apt.date) {
        // Single event - parse date as local timezone to avoid timezone issues
        const [year, month, day] = apt.date.split("-").map(Number);
        const [hours, minutes] = apt.startTime.split(":").map(Number);

        const startDateTime = new Date(year, month - 1, day, hours, minutes, 0, 0);
        const endDateTime = new Date(year, month - 1, day, hours + 1, minutes, 0, 0);

        result.push({
          id: apt.id,
          title: apt.roomDescription || "",
          start: startDateTime,
          end: endDateTime,
          extendedProps: {
            appointment: apt,
          },
        });
      } else if (apt.recurrence !== "none" && apt.dayOfWeek !== undefined && apt.startDate) {
        // Recurring events - generate instances for next 12 weeks
        const [hours, minutes] = apt.startTime.split(":").map(Number);
        const recurringStartDate = parse(apt.startDate, "yyyy-MM-dd", new Date());

        for (let week = 0; week < 12; week++) {
          const instanceDate = addWeeks(weekStart, week);
          const dayOffset = (apt.dayOfWeek - instanceDate.getDay() + 7) % 7;
          const eventDate = addDays(instanceDate, dayOffset);

          // Skip if before recurring start date
          if (eventDate < recurringStartDate) continue;

          // Skip if biweekly and odd week
          if (apt.recurrence === "biweekly" && week % 2 !== 0) continue;

          const startDateTime = new Date(eventDate);
          startDateTime.setHours(hours, minutes, 0, 0);

          const endDateTime = new Date(startDateTime);
          endDateTime.setHours(hours + 1, minutes, 0, 0);

          result.push({
            id: `${apt.id}-${week}`,
            title: apt.roomDescription || "",
            start: startDateTime,
            end: endDateTime,
            extendedProps: {
              appointment: apt,
              isRecurring: true,
            },
          });
        }
      }
    });

    return result;
  }, [appointments]);

  const handleEventClick = (clickInfo: EventClickArg) => {
    const apt = clickInfo.event.extendedProps.appointment;
    console.log("Event clicked:", clickInfo.event.id);
    console.log("Appointment from event:", apt);
    console.log("Appointment ID to use:", apt.id);
    setSelectedAppointment(apt);
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t("calendar.title")}</h1>
          <p className="text-muted-foreground">{t("calendar.subtitle")}</p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: ["appointments"] });
              toast.success(t("calendar.messages.refreshed"));
            }}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            {t("common.refresh")}
          </Button>
          <Button onClick={() => setOpenForm(true)}>
            <Plus className="mr-2 h-4 w-4" />
            {t("calendar.newAppointment")}
          </Button>
        </div>

        <FormAppointment
          rooms={rooms}
          users={users}
          appointments={appointments}
          open={openForm}
          onOpenChange={setOpenForm}
          showTriggerButton={false}
        />
      </header>

      <Card>
        <CardContent className="p-1">
          <FullCalendar
            plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
            initialView={isMobile ? "timeGridDay" : "timeGridWeek"}
            headerToolbar={
              isMobile
                ? {
                  left: "prev,next",
                  center: "title",
                  right: "today",
                }
                : {
                  left: "prev,next today",
                  center: "title",
                  right: "dayGridMonth,timeGridWeek,timeGrid3Days,timeGridDay",
                }
            }
            views={{
              timeGrid3Days: {
                type: "timeGrid",
                duration: { days: 3 },
                buttonText: "3 Dias",
              },
            }}
            locale="pt-br"
            slotMinTime="08:00:00"
            slotMaxTime="22:00:00"
            slotDuration="00:30:00"
            height="auto"
            allDaySlot={false}
            events={events}
            eventClick={handleEventClick}
            firstDay={1}
            nowIndicator={true}
            dayHeaderFormat={isMobile ? { weekday: "short", day: "numeric", month: "numeric" } : undefined}
            slotLabelFormat={
              isMobile
                ? {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                }
                : undefined
            }
            eventContent={(arg) => {
              const apt = arg.event.extendedProps.appointment;
              const room = rooms.find((r) => r.id === apt.roomId);
              const roomColor = room?.color || "#3b82f6";
              const textColor = room?.textColor || "#ffffff";
              const isNonRecurring = apt.recurrence === "none";

              return (
                <div
                  className={`py-1 px-2 rounded-sm ${isMobile ? "text-sm" : "text-xs"} h-full w-full relative`}
                  style={{
                    backgroundColor: roomColor,
                    color: textColor,
                    filter: "brightness(0.9)",
                  }}
                >
                  {isNonRecurring && (
                    <div className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse rainbow" />
                  )}
                  <div className="font-medium truncate">{arg.event.title}</div>
                  <div className={`${isMobile ? "text-xs" : "text-[10px]"} opacity-90 truncate`}>{apt.userName}</div>
                </div>
              );
            }}
            buttonText={{
              today: "Hoje",
              month: "Mês",
              week: "Semana",
              day: "Dia",
            }}
            eventMinHeight={isMobile ? 50 : 30}
          />
        </CardContent>
      </Card>

      {/* Appointment Details Modal */}
      <Dialog
        open={!!selectedAppointment}
        onOpenChange={() => setSelectedAppointment(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("calendar.appointmentDetails")}</DialogTitle>
            <DialogDescription className="sr-only">{t("calendar.subtitle")}</DialogDescription>
          </DialogHeader>
          {selectedAppointment && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.room")}</p>
                <p className="text-lg">{selectedAppointment.roomDescription}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.user")}</p>
                <p className="text-lg">{selectedAppointment.userName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.time")}</p>
                <p className="text-lg">
                  {selectedAppointment.startTime} - {getEndTime(selectedAppointment.startTime)}
                </p>
              </div>
              {selectedAppointment.recurrence !== "none" && (
                <>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.recurrence")}</p>
                    <p className="text-lg">{t(`calendar.recurrence.${selectedAppointment.recurrence}`)}</p>
                  </div>
                  {selectedAppointment.startDate && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.startDate")}</p>
                      <p className="text-lg">
                        {format(new Date(selectedAppointment.startDate), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
                    </div>
                  )}
                </>
              )}
              {selectedAppointment.date && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.date")}</p>
                  <p className="text-lg">
                    {format(new Date(selectedAppointment.date), "dd/MM/yyyy", { locale: ptBR })}
                  </p>
                </div>
              )}
              <div className="flex gap-2 pt-4">
                <Button
                  variant="destructive"
                  onClick={() => {
                    console.log("Setting deleteId:", selectedAppointment.id);
                    setDeleteId(selectedAppointment.id);
                    setSelectedAppointment(null);
                  }}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t("common.delete")}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setSelectedAppointment(null)}
                >
                  {t("common.cancel")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("calendar.messages.confirmDelete")}</AlertDialogTitle>
            <AlertDialogDescription>{t("messages.confirmDelete")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                console.log("Deleting appointment with ID:", deleteId);
                if (deleteId) {
                  deleteMutation.mutate(deleteId);
                }
              }}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
