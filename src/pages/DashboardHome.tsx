import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";
import { DashboardStats } from "@/components/DashboardStats";
import { DashboardChart } from "@/components/DashboardChart";

const DashboardHome = () => {
  const { t } = useTranslation();

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">
          {t("pages.dashboard.title")}
        </h2>
        <Button className="bg-primary text-primary-foreground">
          {t("pages.dashboard.quickCreate")}
        </Button>
      </div>
      
      {/* Stats Cards */}
      <DashboardStats />
      
      {/* Chart Section */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-7">
        <DashboardChart />
      </div>
    </>
  );
};

export default DashboardHome;