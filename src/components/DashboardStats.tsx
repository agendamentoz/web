import { TrendingUp, TrendingDown, DollarSign, Users, Activity, CreditCard } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';

export function DashboardStats() {
  const { t } = useTranslation();

  const stats = [
    {
      title: t('pages.dashboard.totalRevenue'),
      value: '$1,250.00',
      description: t('pages.dashboard.trendingUp'),
      detail: t('pages.dashboard.visitorsLast6Months'),
      icon: DollarSign,
      trend: 'up',
      change: '+12.5%',
    },
    {
      title: t('pages.dashboard.newCustomers'),
      value: '1,234',
      description: t('pages.dashboard.down20Percent'),
      detail: t('pages.dashboard.acquisitionNeedsAttention'),
      icon: Users,
      trend: 'down',
      change: '-20%',
    },
    {
      title: t('pages.dashboard.activeAccounts'),
      value: '45,678',
      description: t('pages.dashboard.strongRetention'),
      detail: t('pages.dashboard.engagementExceedTargets'),
      icon: CreditCard,
      trend: 'up',
      change: '+12.5%',
    },
    {
      title: t('pages.dashboard.growthRate'),
      value: '4.5%',
      description: t('pages.dashboard.steadyPerformance'),
      detail: t('pages.dashboard.meetsGrowthProjections'),
      icon: Activity,
      trend: 'up',
      change: '+4.5%',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            <stat.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              {stat.trend === 'up' ? (
                <TrendingUp className="h-4 w-4 text-green-500" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500" />
              )}
              <span className={stat.trend === 'up' ? 'text-green-500' : 'text-red-500'}>
                {stat.change}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
            <p className="text-xs text-muted-foreground">{stat.detail}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}