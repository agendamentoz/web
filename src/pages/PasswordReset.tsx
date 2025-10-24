import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/hooks/useTranslation";
import { connect } from "@/integrations/supabase/client";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";

const ALLOWED_DOMAINS = (import.meta.env.VITE_ALLOWED_EMAIL_DOMAINS || "")
  .split(",")
  .map((domain: string) => domain.trim())
  .filter((domain: string) => domain.length > 0);
const DEFAULT_DOMAIN = import.meta.env.VITE_DEFAULT_LOGIN_DOMAIN || "";

const PasswordReset = () => {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const [emailUser, setEmailUser] = useState("");
  const [emailDomain, setEmailDomain] = useState(DEFAULT_DOMAIN);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const email = emailUser + emailDomain;

  if (!isAuthenticated || !user?.profiles?.includes("admin")) {
    return <Navigate
      to="/dashboard"
      replace
    />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error(t("pages.auth.passwordReset.passwordMismatch"));
      return;
    }

    if (newPassword.length < 6) {
      toast.error(t("pages.auth.passwordReset.passwordTooShort"));
      return;
    }

    setIsLoading(true);

    try {
      const { data: { session } } = await connect().auth.getSession();
      if (!session?.access_token) {
        throw new Error("No active session");
      }

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          email,
          newPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to reset password");
      }

      toast.success(t("pages.auth.passwordReset.resetSuccess"));
      setEmailUser("");
      setNewPassword("");
      setConfirmPassword("");

    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : t("pages.auth.passwordReset.resetFailed");
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t("pages.auth.passwordReset.title")}</h1>
          <p className="text-muted-foreground">{t("pages.auth.passwordReset.subtitle")}</p>
        </div>
      </div>

      <Card className="border-none rounded-sm shadow-md">
        <CardHeader>
          <CardTitle>{t("pages.auth.passwordReset.header")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            <div className="grid gap-2">
              <Label htmlFor="email">{t("pages.auth.passwordReset.userEmail")}</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="usuario"
                  value={emailUser}
                  onChange={(e) => setEmailUser(e.target.value)}
                  disabled={isLoading}
                  className="flex-1"
                  required
                />
                <Select
                  value={emailDomain}
                  onValueChange={setEmailDomain}
                  disabled={isLoading}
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
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="grid gap-2">
                <Label htmlFor="newPassword">{t("pages.auth.passwordReset.newPassword")}</Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder={t("pages.auth.passwordReset.newPassword")}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={isLoading}
                    required
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    <span className="sr-only">
                      {showPassword ? "Hide password" : "Show password"}
                    </span>
                  </Button>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="confirmPassword">{t("pages.auth.passwordReset.confirmPassword")}</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder={t("pages.auth.passwordReset.confirmPassword")}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isLoading}
                    required
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={isLoading}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    <span className="sr-only">
                      {showConfirmPassword ? "Hide password" : "Show password"}
                    </span>
                  </Button>
                </div>
              </div>
            </div>

            <Button
              disabled={isLoading}
              type="submit"
            >
              {isLoading ? t("pages.auth.passwordReset.resetting") : t("pages.auth.passwordReset.resetPassword")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
};

export default PasswordReset;
