// Core entity types for the Financial Management System

export interface BaseEntity {
  id: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Residence extends BaseEntity {
  name: string;
  address: string;
}

export interface CostCenter extends BaseEntity {
  name: string;
  description?: string;
}

export interface Category extends BaseEntity {
  name: string;
  type: 'income' | 'expense';
}

export interface Provider extends BaseEntity {
  name: string;
  document: string;
  email?: string;
  phone?: string;
}

// Auth types
export interface User {
  id: string;
  username: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

// Common UI types
export interface DataTableColumn<T> {
  key: keyof T;
  label: string;
  sortable?: boolean;
  render?: (value: any, item: T) => React.ReactNode;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  total: number;
}

export interface SortOptions {
  field: string;
  direction: 'asc' | 'desc';
}

export interface FilterOptions {
  search?: string;
  active?: boolean;
}