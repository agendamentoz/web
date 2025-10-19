import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { appointmentService } from "@/services/local/appointmentService";
import { roomService } from "@/services/local/roomService";
import { userService } from "@/services/local/userService";
import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createAppointmentSchema, AppointmentFormData } from "@/schemas/appointmentSchema";
import { toast } from "sonner";
import { format, startOfWeek, addDays } from "date-fns";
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

export default function CalendarPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<typeof appointments[0] | null>(null);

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

  const timeSlots = appointmentService.getAvailableTimeSlots();
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const form = useForm<AppointmentFormData>({
    resolver: zodResolver(createAppointmentSchema()),
    defaultValues: {
      roomId: "",
      userId: "",
      date: "",
      dayOfWeek: undefined,
      startTime: "",
      recurrence: "none",
    },
  });

  const recurrenceValue = form.watch("recurrence");

  const createMutation = useMutation({
    mutationFn: (data: AppointmentFormData) => appointmentService.create({
      roomId: data.roomId,
      userId: data.userId,
      date: data.date,
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      recurrence: data.recurrence,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success(t("calendar.messages.created"));
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast.error(error.message === "Time slot already booked for this room" 
        ? t("calendar.messages.collision") 
        : t("calendar.messages.error"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: appointmentService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success(t("calendar.messages.deleted"));
      setDeleteId(null);
    },
    onError: () => {
      toast.error(t("calendar.messages.error"));
    },
  });

  const onSubmit = (data: AppointmentFormData) => {
    createMutation.mutate(data);
  };

  const getAppointmentsForSlot = (time: string, dayOfWeek: number) => {
    return appointments.filter((apt) => {
      if (apt.startTime !== time) return false;
      
      if (apt.recurrence === "none") {
        const aptDate = new Date(apt.date!);
        return aptDate.getDay() === dayOfWeek;
      } else {
        return apt.dayOfWeek === dayOfWeek;
      }
    });
  };

  const getEndTime = (startTime: string) => {
    const [hours, minutes] = startTime.split(':').map(Number);
    const endHours = hours + 1;
    return `${String(endHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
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
                          {rooms.filter(r => r.active).map((room) => (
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
                          {users.filter(u => u.active).map((user) => (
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
                            {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                              <SelectItem key={day} value={day.toString()}>
                                {t(`calendar.daysOfWeek.${day}`)}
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
                          {timeSlots.map((time) => (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          ))}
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
        <CardHeader>
          <CardTitle>
            {t("calendar.title")} - {format(weekStart, "MMM dd", { locale: ptBR })} - {format(addDays(weekStart, 6), "MMM dd, yyyy", { locale: ptBR })}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              {/* Header with days */}
              <div className="grid grid-cols-8 gap-2 mb-2">
                <div className="font-semibold text-sm p-2">Horário</div>
                {weekDays.map((day, idx) => (
                  <div key={idx} className="font-semibold text-sm text-center p-2 border-l">
                    {format(day, "EEE dd", { locale: ptBR })}
                  </div>
                ))}
              </div>

              {/* Time slots */}
              {timeSlots.map((time) => (
                <div key={time} className="grid grid-cols-8 gap-2 border-t">
                  <div className="p-2 text-sm font-medium">{time}</div>
                  {weekDays.map((day, idx) => {
                    const slotAppointments = getAppointmentsForSlot(time, day.getDay());
                    return (
                      <div key={idx} className="p-1 min-h-[60px] border-l">
                        {slotAppointments.map((apt) => (
                          <div
                            key={apt.id}
                            className="text-xs p-2 mb-1 rounded bg-primary/10 hover:bg-primary/20 transition-colors cursor-pointer"
                            onClick={() => setSelectedAppointment(apt)}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">{apt.roomDescription}</div>
                              <div className="text-muted-foreground truncate">{apt.userName}</div>
                              <div className="text-muted-foreground text-[10px] mt-1">
                                {time} - {getEndTime(time)}
                              </div>
                              {apt.recurrence !== "none" && (
                                <Badge variant="secondary" className="text-xs mt-1">
                                  {t(`calendar.recurrence.${apt.recurrence}`)}
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Appointment Details Modal */}
      <Dialog open={!!selectedAppointment} onOpenChange={() => setSelectedAppointment(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("calendar.appointmentDetails")}</DialogTitle>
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
                <p className="text-lg">{selectedAppointment.startTime} - {getEndTime(selectedAppointment.startTime)}</p>
              </div>
              {selectedAppointment.recurrence !== "none" && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.recurrence")}</p>
                  <p className="text-lg">{t(`calendar.recurrence.${selectedAppointment.recurrence}`)}</p>
                </div>
              )}
              {selectedAppointment.date && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t("calendar.fields.date")}</p>
                  <p className="text-lg">{format(new Date(selectedAppointment.date), "dd/MM/yyyy", { locale: ptBR })}</p>
                </div>
              )}
              <div className="flex gap-2 pt-4">
                <Button
                  variant="destructive"
                  onClick={() => {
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
            <AlertDialogDescription>
              {t("messages.confirmDelete")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate(deleteId)}>
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
