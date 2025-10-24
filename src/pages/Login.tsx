import { LanguageSwitch } from "@/components/shared/LanguageSwitch";
import { Logo } from "@/components/shared/Logo.tsx";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/hooks/useTranslation";
import { getParameter, setParameter } from "@/lib/parameters";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";

const Login = () => {
  const { t } = useTranslation();
  const { login, isAuthenticated, isLoading } = useAuth();
  const ALLOWED_DOMAINS = (import.meta.env.VITE_ALLOWED_EMAIL_DOMAINS || "")
    .split(",")
    .map((domain: string) => domain.trim())
    .filter((domain: string) => domain.length > 0);

  const DEFAULT_DOMAIN = import.meta.env.VITE_DEFAULT_LOGIN_DOMAIN || "";

  const devUsername = import.meta.env.VITE_DEV_USERNAME;
  const devPassword = import.meta.env.VITE_DEV_PASSWORD;

  const [emailUser, setEmailUser] = useState(devUsername || "");
  const [emailDomain, setEmailDomain] = useState<string>(String(getParameter("default_email", DEFAULT_DOMAIN)));
  const [password, setPassword] = useState(devPassword || "");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) {
    return <Navigate
      to="/dashboard"
      replace
    />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const fullEmail = emailUser + emailDomain;
      await login(fullEmail, password, rememberMe);
    } catch (err: unknown) {
      const errorMessage = t("pages.auth.loginFailed");
      setError(errorMessage);
      toast.error(errorMessage);
    }
  };

  return (
    <div className="container relative h-screen flex-col items-center justify-center grid lg:max-w-none lg:grid-cols-2 lg:px-0">
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitch />
      </div>

      <div className="relative hidden h-full flex-col bg-muted p-10 text-white lg:flex dark:border-r">
        <div className="absolute inset-0 bg-muted" />

        <div className="relative z-20 mt-auto">
          <blockquote>
            <Logo height="100px" />
          </blockquote>
        </div>
      </div>

      <div className="lg:p-8">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 max-w-[420px]">
          <div className="flex flex-col space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{t("pages.auth.signInToContinue")}</h1>
            <p className="text-sm text-muted-foreground">{t("pages.auth.enterEmailPassword")}</p>
          </div>

          <div className="grid gap-6">
            <form onSubmit={handleSubmit}>
              <div className="grid gap-2">
                <div className="grid gap-1">
                  <Label htmlFor="email">{t("pages.auth.email")}</Label>
                  <div className="flex flex-col gap-2 xs:flex-row">
                    <Input
                      id="emailUser"
                      placeholder={t("pages.auth.emailUsername")}
                      type="text"
                      autoCapitalize="none"
                      autoComplete="username"
                      autoCorrect="off"
                      disabled={isLoading}
                      value={emailUser}
                      onChange={(e) => setEmailUser(e.target.value)}
                      required
                      className="flex-1"
                    />
                    <Select
                      value={emailDomain}
                      onValueChange={(value) => {
                        setEmailDomain(value);
                        setParameter("default_email", value);
                      }}
                      disabled={isLoading}
                    >
                      <SelectTrigger className="w-full xs:w-[190px]">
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
                <div className="grid gap-1">
                  <Label
                    className="sr-only"
                    htmlFor="password"
                  >
                    {t("pages.auth.password")}
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      placeholder={t("pages.auth.password")}
                      type={showPassword ? "text" : "password"}
                      autoCapitalize="none"
                      autoComplete="current-password"
                      disabled={isLoading}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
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
                      <span className="sr-only">{showPassword ? "Hide password" : "Show password"}</span>
                    </Button>
                  </div>
                </div>
                <div className="flex items-center space-x-2 px-0 py-[4px]">
                  <Checkbox
                    id="remember"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                  />
                  <Label
                    htmlFor="remember"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 py-[2px]"
                  >
                    {t("pages.auth.rememberMe")}
                  </Label>
                </div>
                {error && (
                  <Alert
                    variant="destructive"
                    className="animate-bounce-3"
                  >
                    <AlertCircle className="h-4 w-4 animate-pulse" />
                    <AlertDescription className="text-center pl-0">
                      {error}
                    </AlertDescription>
                  </Alert>
                )}
                <Button
                  disabled={isLoading}
                  type="submit"
                  className="w-full"
                >
                  {isLoading ? t("common.loading") : t("pages.auth.signIn")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
