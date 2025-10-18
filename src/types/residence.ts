export interface Residence {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  type: 'house' | 'apartment' | 'condo' | 'other';
  status: 'active' | 'inactive' | 'maintenance';
  residents: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ResidenceFilters {
  search?: string;
  type?: string;
  status?: string;
  city?: string;
}