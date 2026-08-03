import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createRoomSchema, RoomFormData } from "@/schemas/roomSchema";
import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getService } from "@/services";
import { RoomService } from "@/types/services";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { connect } from "@/integrations/supabase/client";

import { useEffect, useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import Event from "@/components/shared/Event.tsx";

export default function RoomForm() {
  const roomService = getService('room') as RoomService;
  const { user } = useAuth();

  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const queryClient = useQueryClient();
  const isEditing = !!id;

  const { data: room } = useQuery({
    queryKey: ["rooms", id],
    queryFn: () => roomService.getById(id!),
    enabled: isEditing,
  });

  const { data: businessUnits = [] } = useQuery({
    queryKey: ["business_units", user?.organizationId],
    queryFn: async () => {
      const { data, error } = await connect()
        .from("business_units")
        .select("*")
        .eq("organization_id", user!.organizationId!)
        .order("name", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.organizationId,
  });

  const defaultBusinessUnitId = useMemo(() => {
    return businessUnits[0]?.id;
  }, [businessUnits]);

  const form = useForm<RoomFormData>({
    resolver: zodResolver(createRoomSchema()),
    defaultValues: {
      description: "",
      color: "#3b82f6",
      textColor: "#ffffff",
      active: true,
    },
  });

  useEffect(() => {
    if (room) {
      form.reset({
        description: room.description,
        color: room.color,
        textColor: room.textColor,
        active: room.active,
      });
    }
  }, [room, form]);

  const mutation = useMutation({
    mutationFn: async (data: RoomFormData) => {
      if (isEditing) {
        return roomService.update(id, data);
      }
      return roomService.create({
        description: data.description,
        color: data.color,
        textColor: data.textColor,
        active: data.active,
        businessUnitId: defaultBusinessUnitId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      toast.success(isEditing ? t("rooms.messages.updated") : t("rooms.messages.created"));
      navigate("/dashboard/rooms/list");
    },
    onError: (error: Error) => {
      console.error("Erro ao salvar sala:", error);
      const errorMessage = error?.message || t("rooms.messages.error");
      toast.error(errorMessage);
    },
  });

  const onSubmit = (data: RoomFormData) => {
    mutation.mutate(data);
  };

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">
            {isEditing ? t("common.edit") : t("rooms.addNew")}
          </h1>
          <p className="text-muted-foreground">{t("rooms.subtitle")}</p>
        </div>
      </div>

      <Card className="border-none rounded-sm shadow-md">
        <CardHeader>
          <CardTitle>
            {isEditing ? t("common.edit") : t("common.add")} {t("rooms.title")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("rooms.fields.description")}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t("rooms.fields.descriptionPlaceholder")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("rooms.fields.color")}</FormLabel>
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="color"
                            {...field}
                            className="w-20 h-10 cursor-pointer"
                          />
                          <Input
                            type="text"
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="#3b82f6"
                            className="flex-1"
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="textColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("rooms.fields.textColor")}</FormLabel>
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="color"
                            {...field}
                            className="w-20 h-10 cursor-pointer"
                          />
                          <Input
                            type="text"
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="#ffffff"
                            className="flex-1"
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div>
                  <FormLabel>{t("rooms.fields.preview")}</FormLabel>
                  <Card className="mt-2 border-none shadow-none max-w-[200px]">
                    <CardContent className="fc p-4">
                      <div className="fc-timegrid-event-harness fc-timegrid-event-harness-inset" style={{ position: 'relative', height: '60px' }}>
                        <div className="fc-event fc-event-start fc-event-end fc-timegrid-event fc-v-event">
                          <div className="fc-event-main">
                            <Event
                              isMobile={false}
                              roomColor={form.watch("color")}
                              textColor={form.watch("textColor")}
                              isNonRecurring={true}
                              title={form.watch("description") || t("rooms.fields.descriptionPlaceholder")}
                              userName="Estagiário Exemplo"
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {isEditing && (
                <FormField
                  control={form.control}
                  name="active"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>{t("rooms.fields.active")}</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
              )}

              <div className="flex gap-2">
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? t("common.saving") : t("common.save")}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                  {t("common.cancel")}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </section>
  );
}
