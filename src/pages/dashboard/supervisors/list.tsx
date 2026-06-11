import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { getService } from "@/services";
import { UserService } from "@/types/services";
import { useTranslation } from "@/hooks/useTranslation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const PAGE_SIZE = 20;

export default function SupervisorsList () {
  const userService = getService("user") as UserService;

  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get("search") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const handleSearchChange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set("search", value);
    else next.delete("search");
    next.delete("page");
    setSearchParams(next, { replace: true });
  };

  const handlePageChange = (newPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (newPage > 1) next.set("page", String(newPage));
    else next.delete("page");
    setSearchParams(next, { replace: true });
  };

  const { data, isLoading } = useQuery({
    queryKey: ["supervisors", "page", { page, search: searchTerm }],
    queryFn: () => userService.paginate({ search: searchTerm || undefined, profile: "supervisor", page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const supervisors = data?.items ?? [];
  const total = data?.total ?? 0;

  const deleteMutation = useMutation({
    mutationFn: userService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supervisors"] });
      toast.success(t("supervisors.messages.deleted"));
      setDeleteId(null);
    },
    onError: () => {
      toast.error(t("supervisors.messages.error"));
    },
  });

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t("supervisors.title")}</h1>
          <p className="text-muted-foreground">{t("supervisors.subtitle")}</p>
        </div>

        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              placeholder={t("common.search")}
              className="pl-9 w-64"
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <Link to="/dashboard/supervisors/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t("supervisors.addNew")}
            </Button>
          </Link>
        </div>
      </header>

      <Card className="border-none rounded-sm shadow-md">
        <CardContent className="p-6">
          {isLoading ? (
            <p className="text-center text-muted-foreground">{t("common.loading")}</p>
          ) : supervisors.length === 0 ? (
            <p className="text-center text-muted-foreground">{t("common.noData")}</p>
          ) : (
            <>
              <div className="border border-border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("users.fields.name")}</TableHead>
                      <TableHead>{t("users.fields.email")}</TableHead>
                      <TableHead className="text-center">{t("common.active")}</TableHead>
                      <TableHead className="text-right">{t("common.actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {supervisors.map((supervisor) => (
                      <TableRow key={supervisor.id}>
                        <TableCell className="font-medium">{supervisor.name}</TableCell>
                        <TableCell>{supervisor.email}</TableCell>
                        <TableCell className="text-center">
                          {supervisor.active ? (
                            <Badge variant="default">{t("common.active")}</Badge>
                          ) : (
                            <Badge variant="secondary">{t("common.inactive")}</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/dashboard/supervisors/${supervisor.id}`)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteId(supervisor.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <PaginationControls
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("users.messages.confirmDelete")}</AlertDialogTitle>
            <AlertDialogDescription>{t("messages.confirmDelete")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate(deleteId)}>
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
