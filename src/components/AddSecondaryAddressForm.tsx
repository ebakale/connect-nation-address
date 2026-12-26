import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Loader2 } from 'lucide-react';
import { useCitizenAddresses } from '@/hooks/useCAR';
import { PremisesFields, checkPremises, premisesShape } from '@/components/PremisesChoice';
import { useTranslation } from 'react-i18next';

const formSchema = z.object({
  ...premisesShape,
  uac: z.string().min(1, 'UAC is required'),
}).superRefine(checkPremises);

type FormData = z.infer<typeof formSchema>;

interface AddSecondaryAddressFormProps {
  onSuccess?: () => void;
  /** The building has no code yet: ask for one instead */
  onRequestNew?: () => void;
}

export function AddSecondaryAddressForm({ onSuccess, onRequestNew }: AddSecondaryAddressFormProps) {
  const { t } = useTranslation(['address', 'common']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addSecondaryAddress } = useCitizenAddresses();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: { uac: '' },
  });

  const onSubmit = async (data: FormData) => {
    try {
      setIsSubmitting(true);
      
      await addSecondaryAddress({
        scope: data.scope!,
        uac: data.uac,
        unit_uac: data.scope === 'UNIT' ? data.unit_uac : undefined,
      });

      form.reset();
      onSuccess?.();
    } catch (error) {
      // Error handling is done in the hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="uac"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('address:uacCode')}</FormLabel>
              <FormControl>
                <Input 
                  placeholder={t('address:uacPlaceholder')} 
                  {...field} 
                  className="font-mono"
                />
              </FormControl>
              <FormDescription>
                {t('address:secondaryUacDescription')}
              </FormDescription>
              {onRequestNew && (
                <Button type="button" variant="link" className="h-auto whitespace-normal p-0 text-left" onClick={onRequestNew}>
                  {t('address:finder.notListed')}
                </Button>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <PremisesFields hint={t('address:secondaryScopeDescription')} disabled={isSubmitting} />

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t('address:addSecondary')}
        </Button>
      </form>
    </Form>
  );
}