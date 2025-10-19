import { useQuery } from "@tanstack/react-query";
import { getService } from "@/services";
import { RoomService } from "@/types/services";
import { useTranslation } from "@/hooks/useTranslation";
import { useUserRole } from "@/hooks/useUserRole";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, DoorOpen } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { useState } from "react";

export default function RoomsOverview() {
  const roomService = getService('room') as RoomService;

  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const { isAdmin } = useUserRole();

  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ["rooms", "recent"],
    queryFn: () => roomService.list({ limit: 5 }),
  });

  const filteredRooms = rooms.filter((room) =>
    room.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t("rooms.title")}</h1>
          <p className="text-muted-foreground">{t("rooms.subtitle")}</p>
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
          {isAdmin && (
            <Link to="/dashboard/rooms/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t("rooms.addNew")}
              </Button>
            </Link>
          )}
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>{t("rooms.recent")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground">{t("common.loading")}</p>
          ) : filteredRooms.length === 0 ? (
            <EmptyState
              icon={DoorOpen}
              title={t("rooms.emptyState.title")}
              description={t("rooms.emptyState.description")}
              action={{
                label: t("rooms.addNew"),
                onClick: () => navigate("new"),
              }}
            />
          ) : (
            <>
              <div className="border border-border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("rooms.fields.description")}</TableHead>
                      <TableHead className="text-center">{t("common.active")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRooms.map((room) => (
                      <TableRow
                        key={room.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => navigate(room.id)}
                      >
                        <TableCell className="font-medium">{room.description}</TableCell>
                        <TableCell className="text-center">
                          {room.active ? (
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
                  <Button variant="outline">{t("rooms.viewAll")}</Button>
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
