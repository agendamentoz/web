export interface Organization {
  id: string;
  label: string;
  imgUrl?: string;
  createdAt: string;
}

export interface OrganizationService {
  getById(id: string): Promise<Organization | null>;
}
