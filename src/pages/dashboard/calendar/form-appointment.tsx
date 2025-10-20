import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, nextDay, parse } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { AppointmentFormData, createAppointmentSchema } from "@/schemas/appointmentSchema";
import { getService } from "@/services";
import { AppointmentService } from "@/types/services";
import { Room } from "@/types/room";
import { User } from "@/types/user";
import { AppointmentWithDetails } from "@/types/appointment";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";

interface FormAppointmentProps {
  rooms: Room[];
  users: User[];
  appointments: AppointmentWithDetails[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showTriggerButton?: boolean;
}

export default function FormAppointment ({ rooms, users, appointments, open, onOpenChange, showTriggerButton = true }: FormAppointmentProps) {
  const { t } = useTranslation();
  const appointmentService = getService("appointment") as AppointmentService;
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { refetch } = useQuery({
    queryKey: ["appointments"],
    queryFn: () => appointmentService.listWithDetails(),
  });
  const { user } = useAuth();
  const { isTrainee } = useUserRole();

  // Generate time slots based on working hours with 30-minute intervals
  const timeSlots = useMemo(() => {
    const slots: string[] = [];
    const startTime = import.meta.env.VITE_WORKING_HOURS_START || "10:00";
    const endTime = import.meta.env.VITE_WORKING_HOURS_END || "20:00";

    // Parse hours from HH:MM format
    const startHour = parseInt(startTime.split(":")[0]);
    const endHour = parseInt(endTime.split(":")[0]);

    for (let hour = startHour; hour <= endHour; hour++) {
      slots.push(`${String(hour).padStart(2, "0")}:00`);
      if (hour >= endHour - 1) {
        break;
      }
      slots.push(`${String(hour).padStart(2, "0")}:30`);
    }
    return slots;
  }, []);

  const form = useForm<AppointmentFormData>({
    resolver: zodResolver(createAppointmentSchema()),
    defaultValues: {
      roomId: "",
      userId: isTrainee && user?.id ? user.id : "",
      date: "",
      dayOfWeek: undefined,
      startTime: "",
      recurrence: "none",
      startDate: "",
      description: "",
    },
  });

  useEffect(() => {
    if (isTrainee && user?.id) {
      form.setValue("userId", user.id, { shouldValidate: true });
    }
  }, [isTrainee, user?.id, form]);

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
  useEffect(() => {
    if (nextDateForDayOfWeek && recurrenceValue !== "none") {
      form.setValue("startDate", nextDateForDayOfWeek);
    }
  }, [nextDateForDayOfWeek, recurrenceValue, form]);

  // Get unavailable time slots based on the selected room and date/day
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

      // Check non-recurring appointment against a specific date
      if (
        recurrenceValue === "none" &&
        selectedDate &&
        selectedDate.trim() !== "" &&
        apt.recurrence === "none" &&
        apt.date === selectedDate
      ) {
        const formattedDate = format(parse(apt.date!, "yyyy-MM-dd", new Date()), "dd/MM/yyyy");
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
        description: data.description,
      }),
    onSuccess: () => {
      toast.success(t("calendar.messages.created"));
      handleOpenChange(false);
      form.reset({
        roomId: "",
        userId: isTrainee && user?.id ? user.id : "",
        date: "",
        dayOfWeek: undefined,
        startTime: "",
        recurrence: "none",
        startDate: "",
        description: "",
      });
      refetch();
    },
    onError: (error: Error) => {
      console.error("Create mutation error:", error);
      if (error.message === "Time slot already booked for this room") {
        toast.error(t("calendar.messages.collision"));
      } else if (error.message === "User already has an appointment at this time") {
        toast.error(t("calendar.messages.userCollision"));
      } else {
        toast.error(t("calendar.messages.error"));
      }
    },
  });

  const onSubmit = (data: AppointmentFormData) => {
    createMutation.mutate(data);
  };

  const isOpen = open ?? isDialogOpen;
  const handleOpenChange = (value: boolean) => {
    onOpenChange?.(value);
    setIsDialogOpen(value);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={handleOpenChange}
    >
      {showTriggerButton && (
        <DialogTrigger asChild>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            {t("calendar.newAppointment")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <DialogHeader>
          <DialogTitle>{t("calendar.newAppointment")}</DialogTitle>
          <DialogDescription className="sr-only">{t("calendar.subtitle")}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="roomId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("calendar.fields.room")}</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("calendar.fields.roomPlaceholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {rooms
                        .filter((r) => r.active)
                        .map((room) => (
                          <SelectItem
                            key={room.id}
                            value={room.id}
                          >
                            {room.description}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!isTrainee && (
              <FormField
                control={form.control}
                name="userId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("calendar.fields.user")}</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t("calendar.fields.userPlaceholder")} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users
                          .filter((u) => u.active)
                          .map((user) => (
                            <SelectItem
                              key={user.id}
                              value={user.id}
                            >
                              {(user?.nickname || user?.name?.slice(0, 20))}
                              <span className="text-xs text-muted-foreground"> {user.email}</span>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="recurrence"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("calendar.fields.recurrence")}</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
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
                            <SelectValue placeholder={t("calendar.fields.dayOfWeekPlaceholder")} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(() => {
                            const allowedDaysEnv = import.meta.env.VITE_ALLOWED_DAYS || "1,2,3,4,5";
                            const allowedDays = allowedDaysEnv.split(",").map((d: string) => parseInt(d.trim()));
                            return allowedDays.map((day: number) => (
                              <SelectItem
                                key={day}
                                value={day.toString()}
                              >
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
                          ? format(parse(nextDateForDayOfWeek, "yyyy-MM-dd", new Date()), "dd/MM/yyyy", { locale: ptBR })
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
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("calendar.fields.timePlaceholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {timeSlots.map((time) => {
                        const occupiedInfo = unavailableTimeSlots.get(time);
                        return (
                          <SelectItem
                            key={time}
                            value={time}
                            disabled={!!occupiedInfo}
                          >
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

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("calendar.fields.description")}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t("calendar.fields.descriptionPlaceholder")}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-2 pt-4 justify-end">
              <Button
                type="submit"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? t("common.saving") : t("common.save")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  handleOpenChange(false);
                  form.reset({
                    roomId: "",
                    userId: isTrainee && user?.id ? user.id : "",
                    date: "",
                    dayOfWeek: undefined,
                    startTime: "",
                    recurrence: "none",
                    startDate: "",
                  });
                }}
              >
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
