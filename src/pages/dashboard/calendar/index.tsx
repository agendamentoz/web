import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getService } from "@/services";
import { AppointmentService, RoomService, UserService } from "@/types/services";
import { useTranslation } from "@/hooks/useTranslation";

const appointmentService = getService('appointment') as AppointmentService;
const roomService = getService('room') as RoomService;
const userService = getService('user') as UserService;
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createAppointmentSchema, AppointmentFormData } from "@/schemas/appointmentSchema";
import { toast } from "sonner";
import { format, parse, addWeeks, startOfWeek, endOfWeek, addDays, nextDay } from "date-fns";
import { ptBR } from "date-fns/locale";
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
import { Badge } from "@/components/ui/badge";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import dayGridPlugin from "@fullcalendar/daygrid";
import { EventClickArg, EventInput } from "@fullcalendar/core";
import { useIsMobile } from "@/hooks/use-mobile";

export default function CalendarPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<(typeof appointments)[0] | null>(null);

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

  // Generate time slots from 08:00 to 18:00 with 30-minute intervals
  const timeSlots = useMemo(() => {
    const slots: string[] = [];
    for (let hour = 8; hour <= 18; hour++) {
      slots.push(`${String(hour).padStart(2, "0")}:00`);
      if (hour < 18) {
        slots.push(`${String(hour).padStart(2, "0")}:30`);
      }
    }
    return slots;
  }, []);

  const form = useForm<AppointmentFormData>({
    resolver: zodResolver(createAppointmentSchema()),
    defaultValues: {
      roomId: "",
      userId: "",
      date: "",
      dayOfWeek: undefined,
      startTime: "",
      recurrence: "none",
      startDate: "",
    },
  });

  const recurrenceValue = form.watch("recurrence");
  const selectedRoomId = form.watch("roomId");
  const selectedDate = form.watch("date");
  const selectedStartDate = form.watch("startDate");
  const selectedDayOfWeek = form.watch("dayOfWeek");

  // Calculate next date for selected day of week
  const nextDateForDayOfWeek = useMemo(() => {
    if (selectedDayOfWeek === undefined || recurrenceValue === "none") return null;

    const today = new Date();
    let nextDate: Date;

    // If today is the selected day, use today
    if (today.getDay() === selectedDayOfWeek) {
      nextDate = today;
    } else {
      // Find the next occurrence of the selected day
      nextDate = nextDay(today, selectedDayOfWeek as 0 | 1 | 2 | 3 | 4 | 5 | 6);
    }

    return format(nextDate, "yyyy-MM-dd");
  }, [selectedDayOfWeek, recurrenceValue]);

  // Auto-set startDate when dayOfWeek changes in recurring mode
  useMemo(() => {
    if (nextDateForDayOfWeek && recurrenceValue !== "none") {
      form.setValue("startDate", nextDateForDayOfWeek);
    }
  }, [nextDateForDayOfWeek, recurrenceValue, form]);

  // Get unavailable time slots based on selected room and date/day
  const unavailableTimeSlots = useMemo(() => {
    if (!selectedRoomId) return new Map<string, string>();

    const unavailable = new Map<string, string>();

    // Helper function to get all slots occupied by an appointment (1 hour = 2 slots of 30 min)
    const getOccupiedSlots = (startTime: string): string[] => {
      const [hours, minutes] = startTime.split(":").map(Number);
      const slots = [startTime];

      // Add the next 30-minute slot
      const nextMinutes = minutes + 30;
      if (nextMinutes >= 60) {
        slots.push(`${String(hours + 1).padStart(2, "0")}:00`);
      } else {
        slots.push(`${String(hours).padStart(2, "0")}:${String(nextMinutes).padStart(2, "0")}`);
      }

      return slots;
    };

    appointments.forEach((apt) => {
      if (apt.roomId !== selectedRoomId) return;

      const occupiedSlots = getOccupiedSlots(apt.startTime);

      // Check non-recurring appointment against specific date
      if (
        recurrenceValue === "none" &&
        selectedDate &&
        selectedDate.trim() !== "" &&
        apt.recurrence === "none" &&
        apt.date === selectedDate
      ) {
        const formattedDate = format(parse(apt.date, "yyyy-MM-dd", new Date()), "dd/MM/yyyy");
        occupiedSlots.forEach((slot) => unavailable.set(slot, formattedDate));
      }

      // Check recurring appointment against selected day of week
      if (
        recurrenceValue !== "none" &&
        selectedDayOfWeek !== undefined &&
        apt.recurrence !== "none" &&
        apt.dayOfWeek === selectedDayOfWeek
      ) {
        const recurrenceText = apt.recurrence === "weekly" ? "Semanal" : "Quinzenal";
        occupiedSlots.forEach((slot) => unavailable.set(slot, recurrenceText));
      }

      // Check if a recurring appointment conflicts with a specific date
      if (
        recurrenceValue === "none" &&
        selectedDate &&
        selectedDate.trim() !== "" &&
        apt.recurrence !== "none" &&
        apt.dayOfWeek !== undefined &&
        apt.startDate
      ) {
        const appointmentDate = parse(selectedDate, "yyyy-MM-dd", new Date());
        const recurringStartDate = parse(apt.startDate, "yyyy-MM-dd", new Date());

        if (appointmentDate >= recurringStartDate && appointmentDate.getDay() === apt.dayOfWeek) {
          const recurrenceText = apt.recurrence === "weekly" ? "Semanal" : "Quinzenal";
          occupiedSlots.forEach((slot) => unavailable.set(slot, recurrenceText));
        }
      }

      // Check if a recurring appointment being created conflicts with existing specific dates
      if (
        recurrenceValue !== "none" &&
        selectedStartDate &&
        selectedStartDate.trim() !== "" &&
        selectedDayOfWeek !== undefined &&
        apt.recurrence === "none" &&
        apt.date
      ) {
        const existingDate = parse(apt.date, "yyyy-MM-dd", new Date());
        const newRecurringStartDate = parse(selectedStartDate, "yyyy-MM-dd", new Date());

        if (existingDate >= newRecurringStartDate && existingDate.getDay() === selectedDayOfWeek) {
          const formattedDate = format(existingDate, "dd/MM/yyyy");
          occupiedSlots.forEach((slot) => unavailable.set(slot, formattedDate));
        }
      }
    });

    return unavailable;
  }, [appointments, selectedRoomId, selectedDate, selectedStartDate, selectedDayOfWeek, recurrenceValue]);

  const createMutation = useMutation({
    mutationFn: (data: AppointmentFormData) =>
      appointmentService.create({
        roomId: data.roomId,
        userId: data.userId,
        date: data.date,
        dayOfWeek: data.dayOfWeek,
        startTime: data.startTime,
        recurrence: data.recurrence,
        startDate: data.startDate,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success(t("calendar.messages.created"));
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      if (error.message === "Time slot already booked for this room") {
        toast.error(t("calendar.messages.collision"));
      } else if (error.message === "User already has an appointment at this time") {
        toast.error(t("calendar.messages.userCollision"));
      } else {
        toast.error(t("calendar.messages.error"));
      }
    },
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

  const onSubmit = (data: AppointmentFormData) => {
    createMutation.mutate(data);
  };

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

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t("calendar.newAppointment")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("calendar.newAppointment")}</DialogTitle>
              <DialogDescription className="sr-only">{t("calendar.subtitle")}</DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="roomId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("calendar.fields.room")}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t("calendar.fields.roomPlaceholder")} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {rooms
                            .filter((r) => r.active)
                            .map((room) => (
                              <SelectItem key={room.id} value={room.id}>
                                {room.description}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="userId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("calendar.fields.user")}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t("calendar.fields.userPlaceholder")} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {users
                            .filter((u) => u.active)
                            .map((user) => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.name} ({user.email})
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="recurrence"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("calendar.fields.recurrence")}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">{t("calendar.recurrence.none")}</SelectItem>
                          <SelectItem value="weekly">{t("calendar.recurrence.weekly")}</SelectItem>
                          <SelectItem value="biweekly">{t("calendar.recurrence.biweekly")}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {recurrenceValue === "none" ? (
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("calendar.fields.date")}</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : (
                  <div className="grid grid-cols-[1fr_auto] gap-4 items-start">
                    <FormField
                      control={form.control}
                      name="dayOfWeek"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("calendar.fields.dayOfWeek")}</FormLabel>
                          <Select
                            onValueChange={(val) => field.onChange(parseInt(val))}
                            value={field.value?.toString()}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {(() => {
                                const allowedDaysEnv = import.meta.env.VITE_ALLOWED_DAYS || "1,2,3,4,5";
                                const allowedDays = allowedDaysEnv.split(",").map((d: string) => parseInt(d.trim()));
                                return allowedDays.map((day: number) => (
                                  <SelectItem key={day} value={day.toString()}>
                                    {t(`calendar.daysOfWeek.${day}`)}
                                  </SelectItem>
                                ));
                              })()}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="startDate"
                      render={({ field }) => (
                        <FormItem className="min-w-[80px]">
                          <FormLabel className="text-sm">{t("calendar.fields.nextDate")}</FormLabel>
                          <div className="pt-2 text-sm font-medium text-muted-foreground">
                            {nextDateForDayOfWeek
                              ? format(parse(nextDateForDayOfWeek, "yyyy-MM-dd", new Date()), "dd/MM/yyyy", {
                                  locale: ptBR,
                                })
                              : "-"}
                          </div>
                          <FormControl>
                            <Input type="hidden" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                <FormField
                  control={form.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("calendar.fields.time")}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t("calendar.fields.timePlaceholder")} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {timeSlots.map((time) => {
                            const occupiedInfo = unavailableTimeSlots.get(time);
                            return (
                              <SelectItem key={time} value={time} disabled={!!occupiedInfo}>
                                {time} {occupiedInfo ? `(${occupiedInfo})` : ""}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 pt-4">
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? t("common.saving") : t("common.save")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsDialogOpen(false);
                      form.reset();
                    }}
                  >
                    {t("common.cancel")}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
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
                    <div className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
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
      <Dialog open={!!selectedAppointment} onOpenChange={() => setSelectedAppointment(null)}>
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
                <Button variant="outline" onClick={() => setSelectedAppointment(null)}>
                  {t("common.cancel")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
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
                deleteId && deleteMutation.mutate(deleteId);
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
