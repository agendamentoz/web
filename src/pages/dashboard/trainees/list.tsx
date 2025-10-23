import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getService } from "@/services";
import { UserService } from "@/types/services";
import { useTranslation } from "@/hooks/useTranslation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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

export default function TraineesList () {
  const userService = getService("user") as UserService;

  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: trainees = [], isLoading } = useQuery({
    queryKey: ["trainees"],
    queryFn: () => userService.list({ profile: "trainee" }),
  });

  const { data: supervisors = [] } = useQuery({
    queryKey: ["supervisors"],
    queryFn: () => userService.list({ profile: "supervisor" }),
  });

  const supervisorsMap = supervisors.reduce((acc, sup) => {
    acc[sup.id] = sup;
    return acc;
  }, {} as Record<string, typeof supervisors[0]>);

  const deleteMutation = useMutation({
    mutationFn: userService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trainees"] });
      toast.success(t("users.messages.deleted"));
      setDeleteId(null);
    },
    onError: (error) => {
      console.error("Delete error:", error);
      toast.error(t("users.messages.deleteError") || t("users.messages.error"));
    },
  });

  const filteredTrainees = trainees
    .filter(
      (trainee) =>
        trainee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        trainee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (supervisorsMap[trainee.userId || ""]?.name || "").toLowerCase().includes(searchTerm.toLowerCase()),
    )
    .map((trainee) => {
      const supervisor = supervisorsMap[trainee.userId || ""] || { name: t("common.unknown"), email: "" };
      return {
        ...trainee,
        supervisor: {
          name: supervisor.name,
          email: supervisor.email,
        }
      };
    })
    .sort((a, b) => {
      const supervisorCompare = a.supervisor.name.localeCompare(b.supervisor.name);
      if (supervisorCompare !== 0) {
        return supervisorCompare;
      }
      return a.name.localeCompare(b.name);
    });

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t("trainees.title")}</h1>
          <p className="text-muted-foreground">{t("trainees.subtitle")}</p>
        </div>

        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("common.search")}
              className="pl-9 w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Link to="/dashboard/trainees/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t("trainees.addNew")}
            </Button>
          </Link>
        </div>
      </header>

      <Card className="border-none rounded-sm shadow-md">
        <CardHeader>
          <CardTitle>{t("common.all")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground">{t("common.loading")}</p>
          ) : filteredTrainees.length === 0 ? (
            <p className="text-center text-muted-foreground">{t("common.noData")}</p>
          ) : (
            <div className="border border-border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("trainees.fields.supervisor")}</TableHead>
                    <TableHead>{t("users.fields.name")}</TableHead>
                    <TableHead className="text-center">{t("common.active")}</TableHead>
                    <TableHead className="text-right">{t("common.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTrainees.map((trainee) => (
                    <TableRow key={trainee.id}>
                      <TableCell>
                        {trainee.supervisor.name}
                        <small className="block text-muted-foreground">{trainee.supervisor.email}</small>
                      </TableCell>
                      <TableCell className="font-medium">
                        {trainee.name}
                        <small className="block text-muted-foreground">{trainee.email}</small>
                      </TableCell>
                      <TableCell className="text-center">
                        {trainee.active ? (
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
                            onClick={() => navigate(`/dashboard/trainees/${trainee.id}`)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteId(trainee.id)}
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
