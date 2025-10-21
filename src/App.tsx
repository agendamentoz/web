import ProtectedRoute from "@/components/ProtectedRoute";
import { FormLoading } from "@/components/shared/LoadingStates";
import { NavigationProgress } from "@/components/shared/NavigationProgress";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { registerService } from "@/services";
import { initParametersFromURL } from "@/lib/parameters";

import { appointmentService } from "@/services/supabase/appointmentService.ts";
import { authService } from "@/services/supabase/authService.ts";
import { roomService } from "@/services/supabase/roomService.ts";
import { userService } from "@/services/supabase/userService.ts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useNavigate } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Account from "./pages/dashboard/Account";
import CalendarPage from "./pages/dashboard/calendar/index";
import RoomForm from "./pages/dashboard/rooms/form";
import RoomsOverview from "./pages/dashboard/rooms/index";
import RoomsList from "./pages/dashboard/rooms/list";
import SupervisorForm from "./pages/dashboard/supervisors/form";
import SupervisorsOverview from "./pages/dashboard/supervisors/index";
import SupervisorsList from "./pages/dashboard/supervisors/list";
import TraineeForm from "./pages/dashboard/trainees/form";
import TraineesOverview from "./pages/dashboard/trainees/index";
import TraineesList from "./pages/dashboard/trainees/list";
import DashboardHome from "./pages/DashboardHome";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import ResidenceForm from "./pages/residence/ResidenceForm";
import ResidenceHome from "./pages/residence/ResidenceHome.tsx";
import ResidenceTable from "./pages/residence/ResidenceTable.tsx";

import "./lib/i18n";

const queryClient = new QueryClient();

registerService("auth", authService);
registerService("appointment", appointmentService);
registerService("room", roomService);
registerService("user", userService);

const RedirectHandler = () => {
  const navigate = useNavigate();

  useEffect(() => {
    if (import.meta.env.PROD) {
      const search = window.location.search;
      if (search.startsWith("?/")) {
        const path = search
          .slice(2)
          .replace(/~and~/g, "&");
        navigate(path, { replace: true });
      }
    }
  }, [navigate]);

  return null;
};

const App = () => {

  initParametersFromURL();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        defaultTheme="system"
        storageKey="ui-theme"
      >
        <Suspense fallback={<FormLoading />}>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter basename={import.meta.env.PROD ? "/calendary/" : undefined} future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
              <RedirectHandler />
              <NavigationProgress />
              <AuthProvider>
                <Routes>
                  <Route
                    path="/"
                    element={<Login />}
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <Dashboard />
                      </ProtectedRoute>
                    }
                  >
                    <Route
                      index
                      element={<DashboardHome />}
                    />

                    {/* Residence routes */}
                    <Route
                      path="residence"
                      element={<ResidenceHome />}
                    />
                    <Route
                      path="residence/search"
                      element={<ResidenceTable />}
                    />
                    <Route
                      path="residence/new"
                      element={<ResidenceForm />}
                    />
                    <Route
                      path="residence/:id"
                      element={<ResidenceForm />}
                    />

                    {/* Rooms routes */}
                    <Route
                      path="rooms"
                      element={<RoomsOverview />}
                    />
                    <Route
                      path="rooms/list"
                      element={<RoomsList />}
                    />
                    <Route
                      path="rooms/new"
                      element={<RoomForm />}
                    />
                    <Route
                      path="rooms/:id"
                      element={<RoomForm />}
                    />

                    {/* Trainees routes */}
                    <Route
                      path="trainees"
                      element={<TraineesOverview />}
                    />
                    <Route
                      path="trainees/list"
                      element={<TraineesList />}
                    />
                    <Route
                      path="trainees/new"
                      element={<TraineeForm />}
                    />
                    <Route
                      path="trainees/:id"
                      element={<TraineeForm />}
                    />

                    {/* Supervisors routes */}
                    <Route
                      path="supervisors"
                      element={<SupervisorsOverview />}
                    />
                    <Route
                      path="supervisors/list"
                      element={<SupervisorsList />}
                    />
                    <Route
                      path="supervisors/new"
                      element={<SupervisorForm />}
                    />
                    <Route
                      path="supervisors/:id"
                      element={<SupervisorForm />}
                    />

                    {/* Calendar routes */}
                    <Route
                      path="calendar"
                      element={<CalendarPage />}
                    />

                    {/* Account routes */}
                    <Route
                      path="account"
                      element={<Account />}
                    />
                  </Route>
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route
                    path="*"
                    element={<NotFound />}
                  />
                </Routes>
              </AuthProvider>
            </BrowserRouter>
          </TooltipProvider>
        </Suspense>
      </ThemeProvider>
    </QueryClientProvider>
  )
};

export default App;
