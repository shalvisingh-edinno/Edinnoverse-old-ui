'use client';

import React, { useEffect, useState } from 'react';
import { useLmsUser } from '@/context/LmsUserContext';
import { DomainThemedButton } from '@/components/domain/DomainThemedButton';
import { ProfileFormField } from '@/components/LMS/ProfileFormField';
import {
  getProfileClassCodeLabel,
  getProfileGradeLabel,
  getProfileSectionLabel,
  isIndependentLearnerProfile,
  normalizeUserProfile,
  type UpdateUserProfilePayload,
} from '@/lib/user-profile';
import {
  buildEditProfileFormState,
  PROFILE_INPUT_ERROR_CLASS,
  sanitizeEditProfilePayload,
  validateEditProfileForm,
  validateProfileField,
  type EditProfileFormPayload,
  type ProfileFieldErrors,
  type ProfileFieldName,
} from '@/lib/profile-form-validation';
import { PhoneNumberInput, showApiErrorToast, toast } from '@edinnoverse/ui';

const READ_ONLY_INPUT_CLASS = 'domain-input w-full cursor-default px-2.5 py-1.5 text-xs opacity-80';

function inputClass(hasError: boolean): string {
  return `domain-input w-full px-2.5 py-1.5 text-xs ${hasError ? PROFILE_INPUT_ERROR_CLASS : ''}`;
}
const ALL_FIELDS_TOUCHED: Record<ProfileFieldName, boolean> = {
  name: true,
  phone: true,
  bio: true,
  address: true,
  city: true,
  state: true,
  country: true,
  pincode: true,
  gender: true,
};
const GENDER_LABELS: Record<string, string> = { male: 'Male', female: 'Female', other: 'Other' };

const WIDE_FIELD_CLASS = 'col-span-full';
/** Long values (email, school) take a full row only in the two-column phone layout. */
const LONG_VALUE_FIELD_CLASS = 'col-span-2 md:col-span-1';

function ReadOnlyField({
  label,
  value,
  required,
  className,
}: {
  label: string;
  value?: string | null;
  required?: boolean;
  className?: string;
}) {
  return (
    <ProfileFormField label={label} required={required} className={className}>
      <input type="text" value={value || '—'} readOnly className={READ_ONLY_INPUT_CLASS} />
    </ProfileFormField>
  );
}

export function ProfileEditPanel({ avatar }: { avatar?: React.ReactNode } = {}) {
  const { userProfile, handleUpdateProfile } = useLmsUser();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EditProfileFormPayload>(() => buildEditProfileFormState(userProfile));
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<ProfileFieldName, boolean>>>({});

  const profile = userProfile ? normalizeUserProfile(userProfile) : null;
  const isIndependentLearner = isIndependentLearnerProfile(userProfile);
  const showError = (field: ProfileFieldName) => (touched[field] ? errors[field] : undefined);

  useEffect(() => {
    if (!editing) setForm(buildEditProfileFormState(userProfile));
  }, [editing, userProfile]);

  const setFieldError = (field: ProfileFieldName, next: UpdateUserProfilePayload) => {
    const fieldError = validateProfileField(field, next);
    setErrors((current) => {
      const updated = { ...current };
      if (fieldError) updated[field] = fieldError;
      else delete updated[field];
      return updated;
    });
  };

  const changeField = (field: ProfileFieldName, value: string | number | undefined) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (touched[field]) setFieldError(field, next);
      return next;
    });
  };

  const blurField = (field: ProfileFieldName) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setFieldError(field, form);
  };

  const startEditing = () => {
    setForm(buildEditProfileFormState(userProfile));
    setErrors({});
    setTouched({});
    setEditing(true);
  };

  const cancelEditing = () => {
    setErrors({});
    setTouched({});
    setEditing(false);
  };

  const saveProfile = async () => {
    const { valid, errors: nextErrors } = validateEditProfileForm(form);
    setTouched(ALL_FIELDS_TOUCHED);
    if (!valid) {
      setErrors(nextErrors);
      toast.warning('Please fix the highlighted fields.', 'Validation Error');
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      await handleUpdateProfile(sanitizeEditProfilePayload(form));
      setEditing(false);
    } catch (error) {
      showApiErrorToast(error, 'API Error', 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const editableInput = (field: ProfileFieldName, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input
      id={`profile-${field}`}
      type="text"
      value={String(form[field] ?? '')}
      onChange={(e) => changeField(field, e.target.value)}
      onBlur={() => blurField(field)}
      className={inputClass(Boolean(showError(field)))}
      aria-invalid={Boolean(showError(field))}
      disabled={saving}
      {...extra}
    />
  );

  return (
    <section className="domain-panel-tokens p-4">
      {avatar ? <div className="mb-3">{avatar}</div> : null}
      <div className="flex flex-wrap items-center justify-between gap-2 min-[1100px]:block">
        <h2 className="domain-heading text-base font-bold">Personal information</h2>
        {!editing ? (
          <div className="min-[1100px]:mt-2.5">
            <DomainThemedButton size="sm" variant="light" icon="✏️" showArrow={false} trailingIcon="" onClick={startEditing}>
              Edit profile
            </DomainThemedButton>
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 md:grid-cols-4 min-[1100px]:grid-cols-1">
        {editing ? (
          <>
            <ProfileFormField label="Full name" htmlFor="profile-name" required error={showError('name')}>
              {editableInput('name')}
            </ProfileFormField>
            <ReadOnlyField label="Email" value={userProfile?.email} className={LONG_VALUE_FIELD_CLASS} />
            <ProfileFormField
              label="Mobile number"
              htmlFor="profile-phone"
              required
              error={showError('phone')}
              className="col-span-2 min-[1100px]:col-span-1"
            >
              <PhoneNumberInput
                id="profile-phone"
                label={false}
                showIcon={false}
                value={form.phone || ''}
                onChange={(nextPhone) => changeField('phone', nextPhone)}
                onBlur={() => blurField('phone')}
                controlClassName={`domain-input flex w-full ${showError('phone') ? PROFILE_INPUT_ERROR_CLASS : ''}`}
                inputClassName="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-xs outline-none"
                disabled={saving}
              />
            </ProfileFormField>
            <ProfileFormField label="Gender" htmlFor="profile-gender" required error={showError('gender')}>
              <select
                id="profile-gender"
                value={form.gender || ''}
                onChange={(e) => changeField('gender', e.target.value)}
                onBlur={() => blurField('gender')}
                className={inputClass(Boolean(showError('gender')))}
                aria-invalid={Boolean(showError('gender'))}
                disabled={saving}
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </ProfileFormField>
            <ProfileFormField label="Country" htmlFor="profile-country" required error={showError('country')}>
              {editableInput('country')}
            </ProfileFormField>
            <ProfileFormField label="State" htmlFor="profile-state" required error={showError('state')}>
              {editableInput('state')}
            </ProfileFormField>
            <ProfileFormField label="City" htmlFor="profile-city" required error={showError('city')}>
              {editableInput('city')}
            </ProfileFormField>
            <ProfileFormField label="Address" htmlFor="profile-address" required error={showError('address')}>
              {editableInput('address')}
            </ProfileFormField>
            <ProfileFormField label="Pincode" htmlFor="profile-pincode" required error={showError('pincode')}>
              {editableInput('pincode', {
                inputMode: 'numeric',
                maxLength: 6,
                placeholder: '6 digits',
                onChange: (e) => changeField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6)),
              })}
            </ProfileFormField>
            <ProfileFormField label="Bio" htmlFor="profile-bio" optional error={showError('bio')} className={WIDE_FIELD_CLASS}>
              <textarea
                id="profile-bio"
                value={form.bio || ''}
                onChange={(e) => changeField('bio', e.target.value)}
                onBlur={() => blurField('bio')}
                rows={3}
                maxLength={500}
                className={`${inputClass(Boolean(showError('bio')))} resize-none`}
                aria-invalid={Boolean(showError('bio'))}
                disabled={saving}
              />
            </ProfileFormField>
          </>
        ) : (
          <>
            <ReadOnlyField label="Full name" value={profile?.name} required />
            <ReadOnlyField label="Email" value={profile?.email} className={LONG_VALUE_FIELD_CLASS} />
            <ReadOnlyField label="Mobile number" value={profile?.phone} required />
            <ReadOnlyField label="Gender" value={GENDER_LABELS[String(profile?.gender ?? '').toLowerCase()]} />
            <ReadOnlyField label="Country" value={profile?.country} />
            <ReadOnlyField label="State" value={profile?.state} />
            <ReadOnlyField label="City" value={profile?.city} />
            <ReadOnlyField label="Address" value={profile?.address} />
            <ReadOnlyField label="Pincode" value={profile?.pincode} />
            {profile?.bio ? <ReadOnlyField label="Bio" value={profile.bio} className={WIDE_FIELD_CLASS} /> : null}
          </>
        )}

        <ReadOnlyField label="School" value={userProfile?.school?.name} className={LONG_VALUE_FIELD_CLASS} />
        <ReadOnlyField label="Grade" value={getProfileGradeLabel(userProfile)} />
        {!isIndependentLearner ? (
          <>
            <ReadOnlyField label="Section" value={getProfileSectionLabel(userProfile)} />
            <ReadOnlyField label="Class code" value={getProfileClassCodeLabel(userProfile)} />
          </>
        ) : null}
      </div>

      {editing ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row min-[1100px]:flex-col">
          <DomainThemedButton size="sm" variant="light" showArrow={false} trailingIcon="" onClick={cancelEditing} disabled={saving}>
            Cancel
          </DomainThemedButton>
          <DomainThemedButton size="sm" showArrow={false} trailingIcon="" onClick={() => void saveProfile()} disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </DomainThemedButton>
        </div>
      ) : null}

      {!isIndependentLearner ? (
        <p className="domain-text-muted mt-3 text-[10px] leading-relaxed">
          School, grade, section and class code are managed by your school.
        </p>
      ) : null}
    </section>
  );
}
