import * as yup from 'yup';
import { isValidE164Phone } from '@edinnoverse/ui';
import type { UpdateUserProfilePayload } from '@/lib/user-profile';
import { buildEditProfileFormValues } from '@/lib/user-profile';

export type EditProfileFormPayload = Omit<UpdateUserProfilePayload, 'grade'>;
export type ProfileFieldName = keyof EditProfileFormPayload;
export type ProfileFieldErrors = Partial<Record<ProfileFieldName, string>>;

export const PROFILE_INPUT_ERROR_CLASS = 'border-red-400/70 focus:border-red-400';

const PINCODE_REGEX = /^\d{6}$/;
const GENDER_OPTIONS = ['male', 'female', 'other'] as const;

function emptyStringToUndefined(value: unknown, originalValue: unknown) {
  if (typeof originalValue === 'string' && originalValue.trim() === '') {
    return undefined;
  }
  return value;
}

function yupErrorsToFieldErrors(error: yup.ValidationError): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};

  for (const inner of error.inner) {
    const field = inner.path as ProfileFieldName | undefined;
    if (field && !errors[field]) {
      errors[field] = inner.message;
    }
  }

  if (Object.keys(errors).length === 0 && error.path) {
    errors[error.path as ProfileFieldName] = error.message;
  }

  return errors;
}

export const editProfileSchema: yup.ObjectSchema<EditProfileFormPayload> = yup.object({
  name: yup
    .string()
    .trim()
    .required('Full name is required.')
    .min(2, 'Name must be at least 2 characters.')
    .max(120, 'Name must be at most 120 characters.'),
  phone: yup
    .string()
    .trim()
    .required('Phone number is required.')
    .test('e164-phone', 'Enter a valid phone number with country code.', (value) =>
      Boolean(value && isValidE164Phone(value)),
    ),
  bio: yup
    .string()
    .trim()
    .transform(emptyStringToUndefined)
    .optional()
    .max(500, 'Bio must be at most 500 characters.'),
  address: yup
    .string()
    .trim()
    .required('Address is required.')
    .max(200, 'Address must be at most 200 characters.'),
  city: yup
    .string()
    .trim()
    .required('City is required.')
    .max(80, 'City must be at most 80 characters.'),
  state: yup
    .string()
    .trim()
    .required('State is required.')
    .max(80, 'State must be at most 80 characters.'),
  country: yup
    .string()
    .trim()
    .required('Country is required.')
    .max(80, 'Country must be at most 80 characters.'),
  pincode: yup
    .string()
    .trim()
    .required('Pincode is required.')
    .matches(PINCODE_REGEX, 'Pincode must be exactly 6 digits.'),
  gender: yup
    .string()
    .trim()
    .required('Gender is required.')
    .lowercase()
    .oneOf([...GENDER_OPTIONS], 'Select a valid gender.'),
});

export function buildEditProfileFormState(profile?: Parameters<typeof buildEditProfileFormValues>[0]): EditProfileFormPayload {
  const { grade: _grade, ...form } = buildEditProfileFormValues(profile);
  return form;
}

export function profileInputClass(hasError: boolean): string {
  return `domain-input w-full px-4 py-2.5 text-sm ${hasError ? PROFILE_INPUT_ERROR_CLASS : ''}`;
}

export function validateEditProfileForm(form: EditProfileFormPayload): {
  valid: boolean;
  errors: ProfileFieldErrors;
} {
  try {
    editProfileSchema.validateSync(form, { abortEarly: false, stripUnknown: true });
    return { valid: true, errors: {} };
  } catch (error) {
    if (error instanceof yup.ValidationError) {
      return { valid: false, errors: yupErrorsToFieldErrors(error) };
    }
    throw error;
  }
}

export function validateProfileField(
  field: ProfileFieldName,
  form: EditProfileFormPayload,
): string | undefined {
  try {
    editProfileSchema.validateSyncAt(field, form, { stripUnknown: true });
    return undefined;
  } catch (error) {
    if (error instanceof yup.ValidationError) {
      return error.message;
    }
    return undefined;
  }
}

export function sanitizeEditProfilePayload(form: EditProfileFormPayload): UpdateUserProfilePayload {
  return editProfileSchema.cast(form, { stripUnknown: true }) as UpdateUserProfilePayload;
}
