import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "@/hooks/useTranslation";
import ResidenceTable from "@/pages/residence/ResidenceTable.tsx";
import { Plus, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";

const ResidenceHome = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t('residence.title')}</h1>
          <p className="text-muted-foreground">
            {t('residence.subtitle')}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => navigate('/dashboard/residence/search')}
          >
            <Search className="mr-2 h-4 w-4" />
            {t('common.search')}
          </Button>
          <Button onClick={() => navigate('/dashboard/residence/new')}>
            <Plus className="mr-2 h-4 w-4" />
            {t('common.add')}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('residence.recent')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResidenceTable preview={true} />
        </CardContent>
      </Card>
    </div>
  );
};

export default ResidenceHome;