import { Room } from "@/types/room";
import { Page, PaginateRoomsParams } from "@/types/services";

const STORAGE_KEY = "rooms";

function getBusinessUnitIdsForOrganization(organizationId?: string): string[] {
  if (!organizationId) return [];
  const stored = localStorage.getItem("business_units");
  const units = stored ? JSON.parse(stored) : [];
  return units
    .filter((bu: { organizationId?: string }) => bu.organizationId === organizationId)
    .map((bu: { id: string }) => bu.id);
}

export const roomService = {
  async paginate(params?: PaginateRoomsParams): Promise<Page<Room>> {
    const stored = localStorage.getItem(STORAGE_KEY);
    let rooms: Room[] = stored ? JSON.parse(stored) : [];

    const buIds = getBusinessUnitIdsForOrganization(params?.organizationId);
    rooms = rooms.filter((r) => r.businessUnitId && buIds.includes(r.businessUnitId));

    if (params?.search) {
      const term = params.search.toLowerCase();
      rooms = rooms.filter((r) => r.description.toLowerCase().includes(term));
    }

    rooms.sort((a, b) => a.description.localeCompare(b.description));

    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 20;
    const from = (page - 1) * pageSize;

    return {
      items: rooms.slice(from, from + pageSize),
      total: rooms.length,
      page,
      pageSize,
    };
  },

  async list(options?: { limit?: number; organizationId?: string }): Promise<Room[]> {
    const stored = localStorage.getItem(STORAGE_KEY);
    let rooms: Room[] = stored ? JSON.parse(stored) : [];

    const buIds = getBusinessUnitIdsForOrganization(options?.organizationId);
    rooms = rooms.filter((r) => r.businessUnitId && buIds.includes(r.businessUnitId));

    if (options?.limit) {
      return rooms.slice(0, options.limit);
    }

    return rooms;
  },

  async getById(id: string): Promise<Room | null> {
    const rooms = await this.list();
    return rooms.find((r) => r.id === id) || null;
  },

  async create(data: Omit<Room, "id" | "createdAt" | "updatedAt">): Promise<Room> {
    const rooms = await this.list();
    const newRoom: Room = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    rooms.push(newRoom);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
    return newRoom;
  },

  async update(id: string, data: Partial<Room>): Promise<Room> {
    const rooms = await this.list();
    const index = rooms.findIndex((r) => r.id === id);

    if (index === -1) {
      throw new Error("Room not found");
    }

    rooms[index] = {
      ...rooms[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
    return rooms[index];
  },

  async delete(id: string): Promise<void> {
    const rooms = await this.list();
    const filtered = rooms.filter((r) => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  },
};
