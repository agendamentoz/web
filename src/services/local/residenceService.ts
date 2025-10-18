import { Residence } from '@/types/residence.ts';
import { ResidenceService } from "@/types/services.ts";

const mockResidences: Residence[] = [
  {
    id: '1',
    name: 'Casa da Praia',
    address: 'Rua das Flores, 123',
    city: 'Santos',
    state: 'SP',
    zipCode: '11015-000',
    type: 'house',
    status: 'active',
    residents: 4,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-20'),
  },
  {
    id: '2',
    name: 'Apartamento Centro',
    address: 'Av. Paulista, 456',
    city: 'São Paulo',
    state: 'SP',
    zipCode: '01310-100',
    type: 'apartment',
    status: 'active',
    residents: 2,
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-18'),
  },
  {
    id: '3',
    name: 'Condomínio Jardim',
    address: 'Rua das Acácias, 789',
    city: 'Campinas',
    state: 'SP',
    zipCode: '13025-000',
    type: 'condo',
    status: 'maintenance',
    residents: 6,
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-15'),
  },
];

export const residenceService: ResidenceService = {
  getResidences: async (preview?: boolean): Promise<Residence[]> => {
    // Simular delay de API
    await new Promise(resolve => setTimeout(resolve, 500));
    if (preview) {
      return mockResidences.slice(0, 2);
    }
    return [...mockResidences];
  },

  getResidence: async (id: string): Promise<Residence | null> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockResidences.find(item => item.id === id) || null;
  },

  postResidence: async (data: Omit<Residence, 'id' | 'createdAt' | 'updatedAt'>): Promise<Residence> => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const newItem: Residence = {
      ...data,
      id: Date.now().toString(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockResidences.push(newItem);
    return newItem;
  },

  putResidence: async (id: string, data: Partial<Residence>): Promise<Residence> => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const index = mockResidences.findIndex(item => item.id === id);
    if (index === -1) throw new Error('Residence not found');
    
    mockResidences[index] = {
      ...mockResidences[index],
      ...data,
      updatedAt: new Date(),
    };
    return mockResidences[index];
  },

  deleteResidence: async (id: string): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockResidences.findIndex(item => item.id === id);
    if (index === -1) throw new Error('Residence not found');
    mockResidences.splice(index, 1);
  },
};