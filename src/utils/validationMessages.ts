// Validation message mapping utility
export const ValidationMessages = {
  // Common validation messages
  required: 'residence.validation.nameRequired',
  minLength: (field: string, length: number) => `residence.validation.${field}MinLength`,
  maxLength: (field: string, length: number) => `residence.validation.${field}MaxLength`,
  length: (field: string) => `residence.validation.${field}Length`,
  format: (field: string) => `residence.validation.${field}Format`,
  min: (field: string) => `residence.validation.${field}Min`,
  max: (field: string) => `residence.validation.${field}Max`,
  integer: (field: string) => `residence.validation.${field}Integer`,

  // Field-specific mappings
  field: {
    name: {
      required: 'residence.validation.nameRequired',
      minLength: 'residence.validation.nameMinLength',
      maxLength: 'residence.validation.nameMaxLength',
    },
    address: {
      required: 'residence.validation.addressRequired',
      minLength: 'residence.validation.addressMinLength',
      maxLength: 'residence.validation.addressMaxLength',
    },
    city: {
      required: 'residence.validation.cityRequired',
      minLength: 'residence.validation.cityMinLength',
      maxLength: 'residence.validation.cityMaxLength',
    },
    state: {
      required: 'residence.validation.stateRequired',
      length: 'residence.validation.stateLength',
      format: 'residence.validation.stateFormat',
    },
    zipCode: {
      required: 'residence.validation.zipCodeRequired',
      format: 'residence.validation.zipCodeFormat',
    },
    type: {
      required: 'residence.validation.typeRequired',
    },
    status: {
      required: 'residence.validation.statusRequired',
    },
    residents: {
      min: 'residence.validation.residentsMin',
      max: 'residence.validation.residentsMax',
      integer: 'residence.validation.residentsInteger',
    },
  }
};

// Helper function to get validation message by field and type
export const getValidationMessage = (field: string, type: string): string => {
  const fieldMessages = ValidationMessages.field[field as keyof typeof ValidationMessages.field];
  if (fieldMessages && fieldMessages[type as keyof typeof fieldMessages]) {
    return fieldMessages[type as keyof typeof fieldMessages];
  }
  
  // Fallback to generic message construction
  return `residence.validation.${field}${type.charAt(0).toUpperCase() + type.slice(1)}`;
};

// Simple validation messages that can be used directly in schemas
export const vm = {
  required: (field: string) => getValidationMessage(field, 'required'),
  minLength: (field: string) => getValidationMessage(field, 'minLength'),
  maxLength: (field: string) => getValidationMessage(field, 'maxLength'),
  length: (field: string) => getValidationMessage(field, 'length'),
  format: (field: string) => getValidationMessage(field, 'format'),
  min: (field: string) => getValidationMessage(field, 'min'),
  max: (field: string) => getValidationMessage(field, 'max'),
  integer: (field: string) => getValidationMessage(field, 'integer'),
};