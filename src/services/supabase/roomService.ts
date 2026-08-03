import { connect } from "@/integrations/supabase/client";
import { Room } from "@/types/room";
import { Page, PaginateRoomsParams, RoomService } from "@/types/services.ts";

async function getBusinessUnitIdsForOrganization(organizationId?: string): Promise<string[]> {
  if (!organizationId) return [];
  const { data, error } = await connect()
    .from("business_units")
    .select("id")
    .eq("organization_id", organizationId);
  if (error) {
    console.error("Error fetching business units:", error);
    throw new Error("Failed to fetch business units");
  }
  return (data || []).map((bu) => bu.id);
}

export const roomService: RoomService = {
  async paginate(params?: PaginateRoomsParams): Promise<Page<Room>> {
    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const businessUnitIds = await getBusinessUnitIdsForOrganization(params?.organizationId);

    let query = connect()
      .from("rooms")
      .select("*", { count: "exact" })
      .in("business_unit_id", businessUnitIds)
      .order("description", { ascending: true });

    if (params?.search) {
      query = query.ilike("description", `%${params.search}%`);
    }

    const { data, error, count } = await query.range(from, to);

    if (error) {
      console.error("Error paginating rooms:", error);
      throw new Error("Failed to paginate rooms");
    }

    return {
      items: (data || []).map((room) => ({
        id: room.id,
        description: room.description,
        color: room.color,
        textColor: room.text_color,
        active: room.active,
        businessUnitId: room.business_unit_id ?? undefined,
        createdAt: room.created_at,
        updatedAt: room.updated_at,
      })),
      total: count ?? 0,
      page,
      pageSize,
    };
  },

  async list(options?: { limit?: number; organizationId?: string }): Promise<Room[]> {
    const businessUnitIds = await getBusinessUnitIdsForOrganization(options?.organizationId);

    let query = connect()
      .from("rooms")
      .select("*")
      .in("business_unit_id", businessUnitIds)
      .order("description", { ascending: true });

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching rooms:", error);
      throw new Error("Failed to fetch rooms");
    }

    return (data || []).map((room) => ({
      id: room.id,
      description: room.description,
      color: room.color,
      textColor: room.text_color,
      active: room.active,
      businessUnitId: room.business_unit_id ?? undefined,
      createdAt: room.created_at,
      updatedAt: room.updated_at,
    }));
  },

  async getById(id: string): Promise<Room | null> {
    const { data, error } = await connect()
      .from("rooms")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("Error fetching room:", error);
      throw new Error("Failed to fetch room");
    }

    if (!data) return null;

    return {
      id: data.id,
      description: data.description,
      color: data.color,
      textColor: data.text_color,
      active: data.active,
      businessUnitId: data.business_unit_id ?? undefined,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async create(data: Omit<Room, "id" | "createdAt" | "updatedAt">): Promise<Room> {
    const { data: newRoom, error } = await connect()
      .from("rooms")
      .insert({
        description: data.description,
        color: data.color,
        text_color: data.textColor,
        active: data.active,
        business_unit_id: data.businessUnitId || null,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating room:", error);
      throw new Error("Failed to create room");
    }

    return {
      id: newRoom.id,
      description: newRoom.description,
      color: newRoom.color,
      textColor: newRoom.text_color,
      active: newRoom.active,
      businessUnitId: newRoom.business_unit_id ?? undefined,
      createdAt: newRoom.created_at,
      updatedAt: newRoom.updated_at,
    };
  },

  async update(id: string, data: Partial<Room>): Promise<Room> {
    const updateData: Record<string, unknown> = {};
    if (data.description !== undefined) updateData.description = data.description;
    if (data.color !== undefined) updateData.color = data.color;
    if (data.textColor !== undefined) updateData.text_color = data.textColor;
    if (data.active !== undefined) updateData.active = data.active;
    if (data.businessUnitId !== undefined) updateData.business_unit_id = data.businessUnitId || null;

    const { data: updatedRoom, error } = await connect()
      .from("rooms")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating room:", error);
      throw new Error("Failed to update room");
    }

    return {
      id: updatedRoom.id,
      description: updatedRoom.description,
      color: updatedRoom.color,
      textColor: updatedRoom.text_color,
      active: updatedRoom.active,
      businessUnitId: updatedRoom.business_unit_id ?? undefined,
      createdAt: updatedRoom.created_at,
      updatedAt: updatedRoom.updated_at,
    };
  },

  async delete(id: string): Promise<void> {
    const { error } = await connect().from("rooms").delete().eq("id", id);

    if (error) {
      console.error("Error deleting room:", error);
      throw new Error("Failed to delete room");
    }
  },
};
