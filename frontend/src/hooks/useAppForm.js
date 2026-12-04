import { VALIDATION_OPTIONS } from '@construction/shared';
import { joiResolver } from '@hookform/resolvers/joi';
import { useForm } from 'react-hook-form';

/** useForm with a shared Joi schema and the same options as the API. Give every field a default. */
export function useAppForm({ schema, defaultValues, ...options }) {
  return useForm({
    resolver: joiResolver(schema, VALIDATION_OPTIONS),
    defaultValues,
    ...options,
  });
}
