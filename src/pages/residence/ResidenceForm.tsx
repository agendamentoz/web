import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Residence } from '@/types/residence';
import { FormLoading } from '@/components/shared/LoadingStates';
import { getService } from "@/services";
import { ResidenceService } from "@/types/services";
import { residenceSchema, ResidenceFormData } from '@/schemas/residenceSchema';
import { useApiError } from '@/hooks/useApiError';

const ResidenceForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { parseApiError, getFieldErrors, getGeneralErrors } = useApiError();
  const isEdit = id !== 'new';

  const residenceService = getService('residence') as ResidenceService;

  const form = useForm<ResidenceFormData>({
    resolver: zodResolver(residenceSchema),
    defaultValues: {
      name: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      type: 'house',
      status: 'active',
      residents: 0,
    },
  });

  const { data: residence, isLoading: isLoadingResidence } = useQuery<Residence | null>({
    queryKey: ['residence', id],
    queryFn: () => residenceService.getResidence(id!),
    enabled: isEdit,
  });

  const createResidence = useMutation<Residence, Error, ResidenceFormData>({
    mutationFn: residenceService.postResidence,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['residences'] });
      toast({
        title: t('common.success'),
        description: t('residence.messages.created'),
      });
      navigate('/dashboard/residence');
    },
    onError: (error) => {
      const apiErrors = parseApiError(error);
      const fieldErrors = getFieldErrors(apiErrors);
      const generalErrors = getGeneralErrors(apiErrors);

      // Set field-specific errors
      Object.entries(fieldErrors).forEach(([field, message]) => {
        form.setError(field as keyof ResidenceFormData, { message });
      });

      // Show general errors in toast
      if (generalErrors.length > 0) {
        toast({
          title: t('common.error'),
          description: generalErrors.join(', '),
          variant: 'destructive',
        });
      } else if (Object.keys(fieldErrors).length === 0) {
        toast({
          title: t('common.error'),
          description: t('residence.messages.error'),
          variant: 'destructive',
        });
      }
    },
  });

  const updateResidence = useMutation<Residence, Error, { id: string; data: ResidenceFormData }>({
    mutationFn: ({ id, data }) => residenceService.putResidence(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['residences'] });
      queryClient.invalidateQueries({ queryKey: ['residence', id] });
      toast({
        title: t('common.success'),
        description: t('residence.messages.updated'),
      });
      navigate('/dashboard/residence');
    },
    onError: (error) => {
      const apiErrors = parseApiError(error);
      const fieldErrors = getFieldErrors(apiErrors);
      const generalErrors = getGeneralErrors(apiErrors);

      // Set field-specific errors
      Object.entries(fieldErrors).forEach(([field, message]) => {
        form.setError(field as keyof ResidenceFormData, { message });
      });

      // Show general errors in toast
      if (generalErrors.length > 0) {
        toast({
          title: t('common.error'),
          description: generalErrors.join(', '),
          variant: 'destructive',
        });
      } else if (Object.keys(fieldErrors).length === 0) {
        toast({
          title: t('common.error'),
          description: t('residence.messages.error'),
          variant: 'destructive',
        });
      }
    },
  });

  useEffect(() => {
    if (isEdit && residence) {
      form.reset({
        name: residence.name || '',
        address: residence.address || '',
        city: residence.city || '',
        state: residence.state || '',
        zipCode: residence.zipCode || '',
        type: residence.type || 'house',
        status: residence.status || 'active',
        residents: residence.residents || 0,
      });
    }
  }, [isEdit, residence, form]);

  const handleSubmit = (data: ResidenceFormData) => {
    if (isEdit) {
      updateResidence.mutate({ id: id!, data });
    } else {
      createResidence.mutate(data);
    }
  };

  // Helper function to translate validation messages
  const translateMessage = (message: string) => {
    if (message.startsWith('residence.validation.')) {
      return t(message);
    }
    return message;
  };

  if (isEdit && isLoadingResidence) {
    return <FormLoading />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/dashboard/residence')}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('common.back')}
        </Button>
        <div>
          <h1 className="text-3xl font-bold">
            {isEdit ? t('residence.form.edit') : t('residence.form.new')}
          </h1>
          <p className="text-muted-foreground">
            {isEdit ? t('residence.form.editSubtitle') : t('residence.form.newSubtitle')}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {isEdit ? t('residence.form.editTitle') : t('residence.form.newTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>{t('residence.fields.name')} *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t('residence.fields.namePlaceholder')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage>
                        {fieldState.error?.message && translateMessage(fieldState.error.message)}
                      </FormMessage>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="residents"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>{t('residence.fields.residents')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          max="50"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage>
                        {fieldState.error?.message && translateMessage(fieldState.error.message)}
                      </FormMessage>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="address"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>{t('residence.fields.address')} *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('residence.fields.addressPlaceholder')}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage>
                      {fieldState.error?.message && translateMessage(fieldState.error.message)}
                    </FormMessage>
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>{t('residence.fields.city')} *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t('residence.fields.cityPlaceholder')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage>
                        {fieldState.error?.message && translateMessage(fieldState.error.message)}
                      </FormMessage>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="state"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>{t('residence.fields.state')} *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="SP"
                          maxLength={2}
                          {...field}
                          onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                        />
                      </FormControl>
                      <FormMessage>
                        {fieldState.error?.message && translateMessage(fieldState.error.message)}
                      </FormMessage>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="zipCode"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>{t('residence.fields.zipCode')} *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="00000-000"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage>
                        {fieldState.error?.message && translateMessage(fieldState.error.message)}
                      </FormMessage>
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>{t('residence.fields.type')} *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="house">{t('residence.type.house')}</SelectItem>
                          <SelectItem value="apartment">{t('residence.type.apartment')}</SelectItem>
                          <SelectItem value="condo">{t('residence.type.condo')}</SelectItem>
                          <SelectItem value="other">{t('residence.type.other')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage>
                        {fieldState.error?.message && translateMessage(fieldState.error.message)}
                      </FormMessage>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel>{t('residence.fields.status')} *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">{t('residence.status.active')}</SelectItem>
                          <SelectItem value="inactive">{t('residence.status.inactive')}</SelectItem>
                          <SelectItem value="maintenance">{t('residence.status.maintenance')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage>
                        {fieldState.error?.message && translateMessage(fieldState.error.message)}
                      </FormMessage>
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/dashboard/residence')}
                >
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={createResidence.isPending || updateResidence.isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {createResidence.isPending || updateResidence.isPending ? t('common.saving') : t('common.save')}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ResidenceForm;