import Event from "@/components/shared/Event.tsx";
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
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTranslation } from "@/hooks/useTranslation";
import { getService } from "@/services";
import { AppointmentService, RoomService, UserService } from "@/types/services";
import { EventClickArg, EventInput } from "@fullcalendar/core";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import { useMutation, useQuery } from "@tanstack/react-query";
import { addDays, addWeeks, differenceInCalendarWeeks, parse, startOfWeek } from "date-fns";
import { Plus, RefreshCw } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useSwipeable } from "react-swipeable";
import { toast } from "sonner";
import FormAppointment from "./form-appointment";
import FormInfo from "./form-info";

export default function CalendarPage () {
  const appointmentService = getService("appointment") as AppointmentService;
  const roomService = getService("room") as RoomService;
  const userService = getService("user") as UserService;

  const WORKING_HOURS_START = import.meta.env.VITE_WORKING_HOURS_START || "10:00";
  const WORKING_HOURS_END = import.meta.env.VITE_WORKING_HOURS_END || "20:00";

  const hiddenDays = useMemo(() => {
    const allowedDaysEnv = import.meta.env.VITE_ALLOWED_DAYS || "1,2,3,4,5";
    const allowedDays = allowedDaysEnv.split(",").map((d: string) => parseInt(d.trim())).filter((d: number) => !isNaN(d) && d >= 0 && d <= 6);
    const allDays = [0, 1, 2, 3, 4, 5, 6];
    return allDays.filter(day => !allowedDays.includes(day));
  }, []);

  const { t } = useTranslation();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<(typeof appointments)[0] | null>(null);
  const [selectedOccurrenceDate, setSelectedOccurrenceDate] = useState<string | null>(null);
  const [openForm, setOpenForm] = useState<boolean>(false);
  const [showOnlyMyAppointments, setShowOnlyMyAppointments] = useState<boolean>(false);
  const [swipeDeltaX, setSwipeDeltaX] = useState<number>(0);
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const calendarRef = useRef<FullCalendar>(null);

  const { data: appointments = [], refetch } = useQuery({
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
      refetch();
      toast.success(t("calendar.messages.deleted"));
      setDeleteId(null);
    },
    onError: (error: Error) => {
      console.error("Delete mutation error:", error);
      toast.error(t("calendar.messages.error"));
    },
  });

  // Convert appointments to FullCalendar events
  const events: EventInput[] = useMemo(() => {
    const result: EventInput[] = [];
    const today = new Date();
    const weekStart = startOfWeek(today, { weekStartsOn: 1 });

    // Filter appointments if showing only user's appointments
    const filteredAppointments = showOnlyMyAppointments && user?.id
      ? appointments.filter(apt => apt.userId === user.id)
      : appointments;

    filteredAppointments.forEach((apt) => {
      if (apt.recurrence === "none" && apt.date) {
        // Single event - parse date as a local timezone to avoid timezone issues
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
            occurrenceDate: apt.date,
          },
        });
        return;
      }

      if (apt.recurrence !== "none" && apt.dayOfWeek !== undefined && apt.startDate) {
        const [hours, minutes] = apt.startTime.split(":").map(Number);
        const recurringStartDate = parse(apt.startDate, "yyyy-MM-dd", new Date());
        const recurringEndDate = apt.endDate ? parse(apt.endDate, "yyyy-MM-dd", new Date()) : null;

        for (let week = 0; week < 12; week++) {
          const instanceDate = addWeeks(weekStart, week);
          const dayOffset = (apt.dayOfWeek - instanceDate.getDay() + 7) % 7;
          const eventDate = addDays(instanceDate, dayOffset);

          if (eventDate < recurringStartDate) continue;
          if (recurringEndDate && eventDate > recurringEndDate) continue; // stop after last date

          const weeksSinceStart = differenceInCalendarWeeks(eventDate, recurringStartDate, { weekStartsOn: 1 });
          if (apt.recurrence === "biweekly" && weeksSinceStart % 2 !== 0) continue;

          const startDateTime = new Date(eventDate);
          startDateTime.setHours(hours, minutes, 0, 0);

          const endDateTime = new Date(startDateTime);
          endDateTime.setHours(hours + 1, minutes, 0, 0);

          const occY = eventDate.getFullYear();
          const occM = String(eventDate.getMonth() + 1).padStart(2, "0");
          const occD = String(eventDate.getDate()).padStart(2, "0");
          const occurrenceDate = `${occY}-${occM}-${occD}`;

          result.push({
            id: `${apt.id}-${week}`,
            title: apt.roomDescription || "",
            start: startDateTime,
            end: endDateTime,
            extendedProps: {
              appointment: apt,
              isRecurring: true,
              occurrenceDate,
            },
          });
        }
      }
    });

    return result;
  }, [appointments, showOnlyMyAppointments, user?.id]);

  const handleEventClick = (clickInfo: EventClickArg) => {
    const apt = clickInfo.event.extendedProps.appointment;
    const occ = clickInfo.event.extendedProps.occurrenceDate as string | undefined;
    setSelectedAppointment(apt);
    setSelectedOccurrenceDate(occ ?? null);
  };

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      setIsNavigating(true);
      calendarRef.current?.getApi().next();
      setSwipeDeltaX(0);
      setTimeout(() => setIsNavigating(false), 300);
    },
    onSwipedRight: () => {
      setIsNavigating(true);
      calendarRef.current?.getApi().prev();
      setSwipeDeltaX(0);
      setTimeout(() => setIsNavigating(false), 300);
    },
    onSwiping: (eventData) => setSwipeDeltaX(eventData.deltaX),
    onSwiped: () => setSwipeDeltaX(0),
    trackMouse: true,
    preventScrollOnSwipe: true,
  });

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="px-1">
          <h1 className="text-3xl font-bold">{t("calendar.title")}</h1>
          <p className="text-muted-foreground">{t("calendar.subtitle")}</p>
        </div>

        <div className="flex gap-4 items-center px-1">
          <div className="flex items-center gap-2">
            <Checkbox
              id="my-appointments"
              checked={showOnlyMyAppointments}
              onCheckedChange={(checked) => setShowOnlyMyAppointments(checked as boolean)}
            />
            <label
              htmlFor="my-appointments"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              {t("calendar.myAppointments")}
            </label>
          </div>
          <Button
            variant="ghost"
            onClick={() => {
              refetch();
              toast.success(t("calendar.messages.refreshed"));
            }}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            <span className="hidden md:block">{t("common.refresh")}</span>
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
          <div {...swipeHandlers} className={`bg-background rounded ${isNavigating ? 'animate-pulse opacity-75' : ''}`}
               style={{
                 transform: `translateX(${swipeDeltaX}px)`,
                 transition: swipeDeltaX === 0 ? "transform 0.2s ease-out" : "none"
               }}
          >
            <FullCalendar
              ref={calendarRef}
              key={`calendar-${isMobile ? "mobile" : "desktop"}`}
              plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
              initialView={isMobile ? "timeGridDay" : "timeGridWeek"}
              headerToolbar={
                isMobile
                  ? {
                    left: "prev,next today",
                    right: "timeGrid3Days,timeGridDay",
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
              slotMinTime={WORKING_HOURS_START}
              slotMaxTime={WORKING_HOURS_END}
              slotDuration="00:30"
              height="auto"
              allDaySlot={false}
              hiddenDays={hiddenDays}
              events={events}
              eventClick={handleEventClick}
              firstDay={1}
              nowIndicator={true}
              dayHeaderFormat={isMobile ? { weekday: "short", day: "numeric", month: "numeric" } : undefined}
              slotLabelFormat={
                isMobile
                  ? undefined
                  : {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  }
              }
              eventContent={(arg) => {
                const apt = arg.event.extendedProps.appointment;
                const room = rooms.find((r) => r.id === apt.roomId);
                const roomColor = room?.color || "#3b82f6";
                const textColor = room?.textColor || "#ffffff";
                const isNonRecurring = apt.recurrence === "none";

                return (
                  <Event
                    isMobile={isMobile}
                    roomColor={roomColor}
                    textColor={textColor}
                    isNonRecurring={isNonRecurring}
                    title={arg.event.title}
                    userName={apt.userName}
                    description={apt.description}
                  />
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
          </div>
        </CardContent>
      </Card>

      {/* Appointment Details Modal */}
      <FormInfo
        open={!!selectedAppointment}
        appointment={selectedAppointment}
        occurrenceDate={selectedOccurrenceDate ?? undefined}
        onClose={() => {
          setSelectedAppointment(null);
          setSelectedOccurrenceDate(null);
        }}
        onDelete={(id) => {
          setDeleteId(id);
          console.log("Setting deleteId:", id);
        }}
      />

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
