import ProtectedRoute from "@/components/ProtectedRoute";
import { FormLoading } from "@/components/shared/LoadingStates";
import { NavigationProgress } from "@/components/shared/NavigationProgress";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import DashboardHome from "./pages/DashboardHome";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import ResidenceForm from "./pages/residence/ResidenceForm";
import ResidenceHome from "./pages/residence/ResidenceHome.tsx";
import ResidenceTable from "./pages/residence/ResidenceTable.tsx";
import "./lib/i18n";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider defaultTheme="system" storageKey="ui-theme">
      <Suspense fallback={<FormLoading />}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <NavigationProgress />
            <AuthProvider>
              <Routes>
                <Route path="/" element={<Login />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<DashboardHome />} />
                  <Route path="residence" element={<ResidenceHome />} />
                  <Route path="residence/search" element={<ResidenceTable />} />
                  <Route path="residence/new" element={<ResidenceForm />} />
                  <Route path="residence/:id" element={<ResidenceForm />} />
                </Route>
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </Suspense>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
