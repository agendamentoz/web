import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createPasswordSchema, createAccountSchema, PasswordFormData, AccountFormData } from "@/schemas/passwordSchema";
import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getService } from "@/services";
import { UserService } from "@/types/services";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

import { useState, useEffect } from "react";
import { ArrowLeft, Eye, EyeOff, User } from "lucide-react";

export default function Account () {
  const userService = getService("user") as UserService;

  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user: authUser, setUser } = useAuth();
  const queryClient = useQueryClient();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const accountForm = useForm<AccountFormData>({
    resolver: zodResolver(createAccountSchema()),
    defaultValues: {
      name: "",
      nickname: "",
    },
  });

  const passwordForm = useForm<PasswordFormData>({
    resolver: zodResolver(createPasswordSchema()),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (authUser) {
      accountForm.reset({
        name: authUser.name,
        nickname: authUser.nickname || "",
      });
    }
  }, [authUser, accountForm]);

  const accountMutation = useMutation({
    mutationFn: async (data: AccountFormData) => {
      if (!authUser) {
        throw new Error(t("common.error"));
      }

      return userService.update(authUser.id, data);
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success(t("users.messages.updated"));
    },
    onError: (error: Error) => {
      console.error("Erro ao atualizar conta:", error);
      const errorMessage = error?.message || t("users.messages.error");
      toast.error(errorMessage);
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async (data: PasswordFormData) => {
      if (!authUser) {
        throw new Error(t("common.error"));
      }

      const { error } = await supabase.auth.updateUser({
        password: data.newPassword,
      });

      if (error) {
        throw new Error(error.message);
      }
    },
    onSuccess: () => {
      toast.success(t("account.passwordChanged"));
      passwordForm.reset();
    },
    onError: (error: Error) => {
      console.error("Erro ao alterar senha:", error);
      const errorMessage = error?.message || t("account.error");
      toast.error(errorMessage);
    },
  });

  const onAccountSubmit = (data: AccountFormData) => {
    accountMutation.mutate(data);
  };

  const onPasswordSubmit = (data: PasswordFormData) => {
    passwordMutation.mutate(data);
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
            {t("account.title")}
          </h1>
          <p className="text-muted-foreground">{t("account.subtitle")}</p>
        </div>
      </div>

      <Card className="border-none rounded-sm shadow-md">
        <CardHeader>
          <CardTitle>
            {t("account.userInfo")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <User className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                <div>
                  <p className="text-sm font-medium">{t("users.fields.name")}</p>
                  <p className="text-sm text-muted-foreground">{authUser?.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">{t("users.fields.email")}</p>
                  <p className="text-sm text-muted-foreground">{authUser?.email}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none rounded-sm shadow-md">
        <CardHeader>
          <CardTitle>
            {t("account.editInfo")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...accountForm}>
            <form
              onSubmit={accountForm.handleSubmit(onAccountSubmit)}
              className="space-y-6"
            >
              <FormField
                control={accountForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("users.fields.name")}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t("users.fields.namePlaceholder")}
                        {...field}
                        disabled
                        className="bg-muted"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={accountForm.control}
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

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={accountMutation.isPending}
                >
                  {accountMutation.isPending ? t("common.saving") : t("common.save")}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="border-none rounded-sm shadow-md">
        <CardHeader>
          <CardTitle>
            {t("account.changePassword")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...passwordForm}>
            <form
              onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <FormField
                  control={passwordForm.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("account.newPassword")}</FormLabel>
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
                  control={passwordForm.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("account.confirmPassword")}</FormLabel>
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

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={passwordMutation.isPending}
                >
                  {passwordMutation.isPending ? t("common.saving") : t("account.changePassword")}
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
