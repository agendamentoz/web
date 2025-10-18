import { useTranslation } from '@/hooks/useTranslation';

export interface ApiError {
  field?: string;
  message: string;
  code?: string;
}

export interface ApiErrorResponse {
  errors?: ApiError[];
  message?: string;
}

export const useApiError = () => {
  const { t } = useTranslation();

  const parseApiError = (error: Error): ApiError[] => {
    try {
      // Try to parse API error response
      const errorData = JSON.parse(error.message) as ApiErrorResponse;
      
      if (errorData.errors && Array.isArray(errorData.errors)) {
        return errorData.errors;
      }
      
      if (errorData.message) {
        return [{ message: errorData.message }];
      }
    } catch {
      // If parsing fails, return generic error
    }
    
    return [{ message: error.message || t('common.error') }];
  };

  const getFieldErrors = (apiErrors: ApiError[]) => {
    const fieldErrors: Record<string, string> = {};
    
    apiErrors.forEach(error => {
      if (error.field) {
        fieldErrors[error.field] = error.message;
      }
    });
    
    return fieldErrors;
  };

  const getGeneralErrors = (apiErrors: ApiError[]) => {
    return apiErrors
      .filter(error => !error.field)
      .map(error => error.message);
  };

  return {
    parseApiError,
    getFieldErrors,
    getGeneralErrors,
  };
};