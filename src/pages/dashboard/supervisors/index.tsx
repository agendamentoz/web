import { useQuery } from "@tanstack/react-query";
import { getService } from "@/services";
import { UserService } from "@/types/services";
import { useTranslation } from "@/hooks/useTranslation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { useState } from "react";

export default function SupervisorsOverview () {
  const userService = getService("user") as UserService;

  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const { data: supervisors = [], isLoading } = useQuery({
    queryKey: ["supervisors", "recent"],
    queryFn: () => userService.list({ limit: 5, profile: "supervisor" }),
  });

  const filteredSupervisors = supervisors.filter((supervisor) =>
    supervisor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supervisor.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
              placeholder={t("common.search")}
              className="pl-9 w-48"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Link to="new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              {t("supervisors.addNew")}
            </Button>
          </Link>
        </div>
      </header>

      <Card className="border-none rounded-sm shadow-md">
        <CardHeader>
          <CardTitle>{t("supervisors.recent")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground">{t("common.loading")}</p>
          ) : filteredSupervisors.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title={t("supervisors.emptyState.title")}
              description={t("supervisors.emptyState.description")}
              action={{
                label: t("supervisors.addNew"),
                onClick: () => navigate("new"),
              }}
            />
          ) : (
            <>
              <div className="border border-border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("users.fields.name")}</TableHead>
                      <TableHead>{t("users.fields.email")}</TableHead>
                      <TableHead className="text-center">{t("common.active")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSupervisors.map((supervisor) => (
                      <TableRow
                        key={supervisor.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => navigate(supervisor.id)}
                      >
                        <TableCell className="font-medium">{supervisor.name}</TableCell>
                        <TableCell>{supervisor.email}</TableCell>
                        <TableCell className="text-center">
                          {supervisor.active ? (
                            <Badge variant="default">{t("common.active")}</Badge>
                          ) : (
                            <Badge variant="secondary">{t("common.inactive")}</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="mt-4 text-right">
                <Link to="list">
                  <Button variant="outline">{t("supervisors.viewAll")}</Button>
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
