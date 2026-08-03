import { connect } from "@/integrations/supabase/client";
import { Organization, OrganizationService } from "@/types/organization";

export const organizationService: OrganizationService = {
  async getById(id: string): Promise<Organization | null> {
    const { data, error } = await connect()
      .from("organizations")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("Error fetching organization:", error);
      throw new Error("Failed to fetch organization");
    }

    if (!data) return null;

    return {
      id: data.id,
      label: data.label,
      imgUrl: data.img_url ?? undefined,
      createdAt: data.created_at,
    };
  },
};
