import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUserRole } from "@/hooks/useUserRole.ts";
import { Calendar, Users, DoorOpen, UserCheck, Heart } from "lucide-react";
import { Link } from "react-router-dom";

const DashboardHome = () => {
  const { t } = useTranslation();
  const { isAdmin } = useUserRole();

  const quickActions = [
    {
      title: "Agendamentos",
      description: "Visualize e gerencie os horários",
      icon: Calendar,
      href: "/dashboard/calendar",
      color: "text-blue-600 dark:text-blue-400"
    }
  ];
  if (isAdmin) {
    quickActions.push({
        title: "Salas",
        description: "Configure as salas disponíveis",
        icon: DoorOpen,
        href: "/dashboard/rooms",
        color: "text-purple-600 dark:text-purple-400"
      },
      {
        title: "Supervisores",
        description: "Gerencie os supervisores",
        icon: UserCheck,
        href: "/dashboard/supervisors",
        color: "text-green-600 dark:text-green-400"
      },
      {
        title: "Estagiários",
        description: "Cadastre e acompanhe os estagiários",
        icon: Users,
        href: "/dashboard/trainees",
        color: "text-orange-600 dark:text-orange-400"
      });
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Heart className="h-6 w-6 text-yellow-500 fill-yellow-500" />
            <CardTitle className="text-2xl">
              Bem-vindo(a) ao espaço de agendamentos
            </CardTitle>
          </div>
          <div className="text-base mt-4 leading-relaxed text-muted-foreground">
            <p className="mb-3">
              Bem-vindo(a) ao espaço de agendamentos da Clínica Escola de Psicologia.
            </p>
          </div>
        </CardHeader>
      </Card>

      {/* Quick Actions */}
      <div>
        <h3 className="text-xl font-semibold mb-4">Acesso Rápido</h3>
        <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                to={action.href}
              >
                <Card className="hover:shadow-lg transition-all duration-300 hover:scale-105 cursor-pointer group h-full">
                <CardContent className="p-3">
                <div className="flex items-center gap-3">
                <div className={`p-1.5 rounded-full bg-muted group-hover:bg-accent transition-colors flex-shrink-0 ${action.color}`}>
                <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                <h4 className="font-semibold text-sm">{action.title}</h4>
                </div>
                </div>
                </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Tips Section */}
      <Card className="bg-background">
        <CardHeader>
          <CardTitle className="text-lg">Dicas para um bom uso</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-3">
            Este é um ambiente de cuidado e organização, criado para facilitar o planejamento
            dos atendimentos e garantir que todos tenham um lugar de escuta e prática.
          </p>
          <p className="mb-3">
            Escolha seu horário, confirme sua disponibilidade e siga o fluxo com atenção.
          </p>
          <p className="font-medium text-foreground">
            Agradecemos a colaboração de todos.
          </p>
          <br/>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Verifique sempre a disponibilidade das salas antes de agendar</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Confirme seus agendamentos com antecedência</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Em caso de cancelamento, avise o quanto antes para liberar o horário</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Mantenha seus dados atualizados no sistema</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardHome;
