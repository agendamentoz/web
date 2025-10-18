import { ResidenceSearchLoading } from "@/components/shared/LoadingStates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/hooks/useTranslation";
import { Residence, ResidenceFilters } from "@/types/residence";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getService } from "@/services";
import { ResidenceService } from "@/types/services";

interface ResidenceTableProps {
  preview?: boolean;
}

const ResidenceTable = ({ preview = false }: ResidenceTableProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [filters, setFilters] = useState<ResidenceFilters>({});

  const residenceService = getService('residence') as ResidenceService;

  const { data: residences = [], isLoading, error } = useQuery<Residence[]>({
    queryKey: ["residences"],
    queryFn: () => residenceService.getResidences(preview),
  });

  const deleteResidence = useMutation<void, Error, string>({
    mutationFn: residenceService.deleteResidence,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["residences"] });
      toast({
        title: t("common.success"),
        description: t("residence.messages.deleted"),
      });
    },
    onError: () => {
      toast({
        title: t("common.error"),
        description: t("residence.messages.error"),
        variant: "destructive",
      });
    },
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      active: "default",
      inactive: "secondary",
      maintenance: "destructive",
    } as const;

    return (
      <Badge variant={variants[status as keyof typeof variants] || "secondary"}>
        {t(`residence.status.${status}`)}
      </Badge>
    );
  };

  const getTypeBadge = (type: string) => {
    return (
      <Badge variant="outline">
        {t(`residence.type.${type}`)}
      </Badge>
    );
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedItems(filteredResidences.map(r => r.id));
    } else {
      setSelectedItems([]);
    }
  };

  const handleSelectItem = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedItems(prev => [...prev, id]);
    } else {
      setSelectedItems(prev => prev.filter(item => item !== id));
    }
  };

  const handleDelete = (id: string) => {
    deleteResidence.mutate(id);
  };

  const filteredResidences = residences.filter(residence => {
    if (filters.search && !residence.name.toLowerCase().includes(filters.search.toLowerCase()) &&
      !residence.address.toLowerCase().includes(filters.search.toLowerCase()) &&
      !residence.city.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }
    if (filters.type && residence.type !== filters.type) return false;
    if (filters.status && residence.status !== filters.status) return false;
    if (filters.city && residence.city !== filters.city) return false;
    return true;
  }).slice(0, preview ? 5 : undefined); // Limit to 5 items in preview mode

  if (isLoading) {
    return <ResidenceSearchLoading />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-2">
          <p className="text-destructive">{t("residence.messages.loadError")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!preview && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/dashboard/residence")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t("common.back")}
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{t("residence.search.title")}</h1>
              <p className="text-muted-foreground">
                {t("residence.search.subtitle")}
              </p>
            </div>
          </div>
          <Button onClick={() => navigate("/dashboard/residence/new")}>
            <Plus className="mr-2 h-4 w-4" />
            {t("common.add")}
          </Button>
        </div>
      )}

      <Card>
        <CardContent className={preview ? "p-0" : "p-6"}>
          {!preview && (
            <div className="flex gap-4 mb-6">
              <Input
                placeholder={t("residence.search.placeholder")}
                value={filters.search || ""}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="max-w-sm"
              />
              <Select
                value={filters.status || "all"}
                onValueChange={(value) => setFilters(prev => ({
                  ...prev,
                  status: value === "all" ? undefined : value
                }))}
              >
                <SelectTrigger className="max-w-[200px]">
                  <SelectValue placeholder={t("residence.fields.status")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("common.all")}</SelectItem>
                  <SelectItem value="active">{t("residence.status.active")}</SelectItem>
                  <SelectItem value="inactive">{t("residence.status.inactive")}</SelectItem>
                  <SelectItem value="maintenance">{t("residence.status.maintenance")}</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={filters.type || "all"}
                onValueChange={(value) => setFilters(prev => ({ ...prev, type: value === "all" ? undefined : value }))}
              >
                <SelectTrigger className="max-w-[200px]">
                  <SelectValue placeholder={t("residence.fields.type")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("common.all")}</SelectItem>
                  <SelectItem value="house">{t("residence.type.house")}</SelectItem>
                  <SelectItem value="apartment">{t("residence.type.apartment")}</SelectItem>
                  <SelectItem value="condo">{t("residence.type.condo")}</SelectItem>
                  <SelectItem value="other">{t("residence.type.other")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  {!preview && (
                    <TableHead className="w-[50px]">
                      <Checkbox
                        checked={selectedItems.length === filteredResidences.length && filteredResidences.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                  )}
                  <TableHead>{t("residence.fields.name")}</TableHead>
                  <TableHead>{t("residence.fields.address")}</TableHead>
                  <TableHead>{t("residence.fields.city")}</TableHead>
                  <TableHead>{t("residence.fields.type")}</TableHead>
                  <TableHead>{t("residence.fields.status")}</TableHead>
                  <TableHead>{t("residence.fields.residents")}</TableHead>
                  {!preview && <TableHead className="w-[50px]"></TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredResidences.map((residence) => (
                  <TableRow
                    key={residence.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => navigate(`/dashboard/residence/${residence.id}`)}
                  >
                    {!preview && (
                      <TableCell>
                        <Checkbox
                          checked={selectedItems.includes(residence.id)}
                          onCheckedChange={(checked) => handleSelectItem(residence.id, checked as boolean)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </TableCell>
                    )}
                    <TableCell className="font-medium">{residence.name}</TableCell>
                    <TableCell>{residence.address}</TableCell>
                    <TableCell>{residence.city}, {residence.state}</TableCell>
                    <TableCell>{getTypeBadge(residence.type)}</TableCell>
                    <TableCell>{getStatusBadge(residence.status)}</TableCell>
                    <TableCell>{residence.residents}</TableCell>
                    {!preview && (
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/dashboard/residence/${residence.id}`);
                              }}
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              {t("common.edit")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(residence.id);
                              }}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              {t("common.delete")}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {!preview && selectedItems.length > 0 && (
            <div className="mt-4 text-sm text-muted-foreground">
              {selectedItems.length} {t("common.itemsSelected")}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ResidenceTable;