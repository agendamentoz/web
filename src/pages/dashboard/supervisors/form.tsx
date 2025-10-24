import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserSchema, UserFormData } from "@/schemas/userSchema";
import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getService } from "@/services";
import { UserService } from "@/types/services";
import { toast } from "sonner";

import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";

const ALLOWED_DOMAINS = (import.meta.env.VITE_ALLOWED_EMAIL_DOMAINS || "")
  .split(",")
  .map((domain: string) => domain.trim())
  .filter((domain: string) => domain.length > 0);
const DEFAULT_SUPERVISOR_DOMAIN = import.meta.env.VITE_DEFAULT_SUPERVISOR_EMAIL_DOMAIN || ALLOWED_DOMAINS[0] || "";

export default function SupervisorForm () {
  const userService = getService("user") as UserService;

  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const queryClient = useQueryClient();
  const isEditing = !!id;

  const [emailUser, setEmailUser] = useState("");
  const [emailDomain, setEmailDomain] = useState(DEFAULT_SUPERVISOR_DOMAIN);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
      confirmPassword: "",
      active: true,
      nickname: "",
    },
  });

  const handleEmailUserChange = (value: string) => {
    setEmailUser(value);
    form.setValue("email", value + emailDomain, { shouldValidate: true });
  };

  const handleEmailDomainChange = (value: string) => {
    setEmailDomain(value);
    form.setValue("email", emailUser + value, { shouldValidate: true });
  };

  useEffect(() => {
    if (user) {
      const [userPart, domainPart] = user.email.split("@");
      setEmailUser(userPart);
      setEmailDomain("@" + domainPart);

      form.reset({
        name: user.name,
        email: user.email,
        active: user.active,
        nickname: user.nickname || "",
        password: "",
        confirmPassword: "",
      });
    } else {
      // Initialize email field on mount for validation
      form.setValue("email", emailUser + emailDomain);
    }
  }, [user, form, emailUser, emailDomain]);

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
      toast.success(isEditing ? t("supervisors.messages.updated") : t("supervisors.messages.created"));
      navigate("/dashboard/supervisors/list");
    },
    onError: (error: Error) => {
      toast.error(error.message || t("supervisors.messages.error"));
    },
  });

  const onSubmit = (data: UserFormData) => {
    // Combine email user and domain
    const fullEmail = emailUser + emailDomain;
    mutation.mutate({ ...data, email: fullEmail });
  };

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">
            {isEditing ? t("common.edit") : t("supervisors.addNew")}
          </h1>
          <p className="text-muted-foreground">{t("supervisors.subtitle")}</p>
        </div>
      </div>

      <Card className="border-none rounded-sm shadow-md">
        <CardHeader>
          <CardTitle>
            {isEditing ? t("common.edit") : t("common.add")} {t("supervisors.title")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6"
            >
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
                name="nickname"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("users.fields.nickname")}</FormLabel>
                    <FormControl>
                      <Input placeholder={t("users.fields.nicknamePlaceholder")} {...field} />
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
                    <div className="flex gap-2">
                      <Input
                        placeholder="usuario"
                        value={emailUser}
                        onChange={(e) => handleEmailUserChange(e.target.value)}
                        disabled={isEditing}
                        className="flex-1"
                      />
                      <Select
                        value={emailDomain}
                        onValueChange={handleEmailDomainChange}
                        disabled={isEditing}
                      >
                        <SelectTrigger className="w-[220px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-background z-50">
                          {ALLOWED_DOMAINS.map((domain) => (
                            <SelectItem
                              key={domain}
                              value={domain}
                            >
                              {domain}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {/* Hidden input to connect to form validation */}
                      <input
                        type="hidden" {...field}
                        value={emailUser + emailDomain}
                      />
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!isEditing && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("users.fields.password")}</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type={showPassword ? "text" : "password"}
                              placeholder={t("users.fields.passwordPlaceholder")}
                              {...field}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowPassword(!showPassword)}
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("users.fields.confirmPassword")}</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type={showConfirmPassword ? "text" : "password"}
                              placeholder={t("users.fields.confirmPasswordPlaceholder")}
                              {...field}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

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
                      <FormLabel>{t("users.fields.active")}</FormLabel>
                    </div>
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? t("common.saving") : t("common.save")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(-1)}
                >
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
