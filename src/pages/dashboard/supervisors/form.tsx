import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserSchema, UserFormData } from "@/schemas/userSchema";
import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getService } from "@/services";
import { UserService } from "@/types/services";
import { toast } from "sonner";

const userService = getService('user') as UserService;
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";

export default function SupervisorForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const queryClient = useQueryClient();
  const isEditing = !!id;

  const { data: user } = useQuery({
    queryKey: ["users", id],
    queryFn: () => userService.getById(id!),
    enabled: isEditing,
  });

  const form = useForm<UserFormData>({
    resolver: zodResolver(createUserSchema(isEditing)),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      active: true,
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        name: user.name,
        email: user.email,
        active: user.active,
        password: "",
      });
    }
  }, [user, form]);

  const mutation = useMutation({
    mutationFn: async (data: UserFormData) => {
      if (isEditing) {
        return userService.update(id, data);
      }
      
      // Check if user exists
      const existingUser = await userService.getByEmail(data.email);
      if (existingUser) {
        // Add supervisor profile
        if (existingUser.profiles.includes("supervisor")) {
          throw new Error(t("users.messages.alreadyExists"));
        }
        return userService.addProfile(data.email, "supervisor");
      }
      
      // Create new user with supervisor profile
      return userService.create({
        name: data.name,
        email: data.email,
        password: data.password || "",
        active: data.active,
        profiles: ["supervisor"],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supervisors"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success(isEditing ? t("users.messages.updated") : t("users.messages.created"));
      navigate("/dashboard/supervisors/list");
    },
    onError: (error: Error) => {
      toast.error(error.message || t("users.messages.error"));
    },
  });

  const onSubmit = (data: UserFormData) => {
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
            {isEditing ? t("common.edit") : t("supervisors.addNew")}
          </h1>
          <p className="text-muted-foreground">{t("supervisors.subtitle")}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {isEditing ? t("common.edit") : t("common.add")} {t("supervisors.title")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("users.fields.name")}</FormLabel>
                    <FormControl>
                      <Input placeholder={t("users.fields.namePlaceholder")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("users.fields.email")}</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder={t("users.fields.emailPlaceholder")}
                        {...field}
                        disabled={isEditing}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!isEditing && (
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("users.fields.password")}</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder={t("users.fields.passwordPlaceholder")}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="active"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>{t("users.fields.active")}</FormLabel>
                    </div>
                  </FormItem>
                )}
              />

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
