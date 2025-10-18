import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';

export function DashboardChart() {
  const { t } = useTranslation();

  return (
    <Card className="col-span-7">
      <CardHeader>
        <CardTitle>{t('pages.dashboard.totalVisitors')}</CardTitle>
        <CardDescription>
          {t('pages.dashboard.totalForThe')} {t('pages.dashboard.lastMonths', { count: 3 })}
        </CardDescription>
      </CardHeader>
      <CardContent className="pl-2">
        <div className="flex justify-end space-x-2 mb-4">
          <Button variant="outline" size="sm">
            {t('pages.dashboard.last3Months')}
          </Button>
          <Button variant="outline" size="sm">
            {t('pages.dashboard.last30Days')}
          </Button>
          <Button variant="outline" size="sm">
            {t('pages.dashboard.last7Days')}
          </Button>
        </div>
        <div className="h-[350px] w-full bg-muted/50 rounded-md flex items-center justify-center">
          <div className="text-center">
            <div className="text-2xl font-bold text-muted-foreground mb-2">📊</div>
            <p className="text-sm text-muted-foreground">
              {t('pages.dashboard.chartPlaceholder')}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {t('pages.dashboard.mockArea')}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}