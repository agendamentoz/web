import { z } from 'zod';
import { vm } from '@/utils/validationMessages';

export const residenceSchema = z.object({
  name: z
    .string()
    .min(1, vm.required('name'))
    .min(2, vm.minLength('name'))
    .max(100, vm.maxLength('name')),
  
  address: z
    .string()
    .min(1, vm.required('address'))
    .min(5, vm.minLength('address'))
    .max(200, vm.maxLength('address')),
  
  city: z
    .string()
    .min(1, vm.required('city'))
    .min(2, vm.minLength('city'))
    .max(100, vm.maxLength('city')),
  
  state: z
    .string()
    .min(1, vm.required('state'))
    .length(2, vm.length('state'))
    .regex(/^[A-Z]{2}$/, vm.format('state')),
  
  zipCode: z
    .string()
    .min(1, vm.required('zipCode'))
    .regex(/^\d{5}-?\d{3}$/, vm.format('zipCode')),
  
  type: z.enum(['house', 'apartment', 'condo', 'other'], {
    required_error: vm.required('type'),
  }),
  
  status: z.enum(['active', 'inactive', 'maintenance'], {
    required_error: vm.required('status'),
  }),
  
  residents: z
    .number()
    .min(0, vm.min('residents'))
    .max(50, vm.max('residents'))
    .int(vm.integer('residents')),
});

export type ResidenceFormData = z.infer<typeof residenceSchema>;