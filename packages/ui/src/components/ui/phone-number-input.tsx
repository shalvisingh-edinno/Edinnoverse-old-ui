'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Phone } from 'lucide-react';
import {
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
  type CountryCode,
} from 'libphonenumber-js';

const DEFAULT_PHONE_COUNTRY: CountryCode = 'IN';
const DROPDOWN_WIDTH = 256;
const DROPDOWN_GAP = 6;
/** Soft cap while typing; libphonenumber length check is authoritative. */
const MAX_NATIONAL_DIGITS = 15;

const regionNames =
  typeof Intl !== 'undefined' && 'DisplayNames' in Intl
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

const getFlagUrl = (country: CountryCode) =>
  `https://flagcdn.com/w40/${country.toLowerCase()}.png`;

const COUNTRY_OPTIONS = getCountries()
  .map((country) => {
    const name = regionNames?.of(country) ?? country;
    const dialCode = `+${getCountryCallingCode(country)}`;
    return {
      country,
      name,
      dialCode,
      search: `${name} ${country} ${dialCode}`.toLowerCase(),
    };
  })
  .sort((a, b) => {
    if (a.country === DEFAULT_PHONE_COUNTRY) return -1;
    if (b.country === DEFAULT_PHONE_COUNTRY) return 1;
    return a.name.localeCompare(b.name);
  });

export function toE164Phone(nationalNumber: string, country: string): string {
  const iso = (country.trim().toUpperCase() || DEFAULT_PHONE_COUNTRY) as CountryCode;
  const parsed = parsePhoneNumberFromString(nationalNumber, iso);
  return parsed?.number ?? '';
}

export function isValidE164Phone(value: string): boolean {
  return Boolean(value?.trim()) && isValidPhoneNumber(value.trim());
}

/** Country-aware mobile validation message, or null when valid. */
export function getMobilePhoneError(
  nationalOrE164: string,
  country?: string | null,
): string | null {
  const digits = nationalOrE164.replace(/[^\d+]/g, '').trim();
  if (!digits || digits === '+') return 'Mobile number is required';

  const iso = (country?.trim().toUpperCase() || DEFAULT_PHONE_COUNTRY) as CountryCode;
  const parsedExisting = parsePhoneNumberFromString(nationalOrE164);
  const national = parsedExisting?.nationalNumber
    ?? nationalOrE164.replace(/[^\d]/g, '');

  if (!national) return 'Mobile number is required';

  const lengthStatus = validatePhoneNumberLength(national, iso);
  if (lengthStatus === 'TOO_SHORT') return 'Mobile number is too short';
  if (lengthStatus === 'TOO_LONG') return 'Mobile number is too long';
  if (lengthStatus === 'INVALID_LENGTH') return 'Enter a valid mobile number length';
  if (lengthStatus === 'NOT_A_NUMBER') return 'Enter digits only';

  const e164 = parsedExisting?.number || toE164Phone(national, iso);
  if (!e164 || !isValidPhoneNumber(e164, iso)) {
    return 'Enter a valid mobile number for the selected country';
  }

  return null;
}

/** Keep typing within a plausible national length for the country. */
export function clampNationalPhoneDigits(
  nextDigits: string,
  country?: string | null,
): string {
  const digits = nextDigits.replace(/[^\d]/g, '').slice(0, MAX_NATIONAL_DIGITS);
  const iso = (country?.trim().toUpperCase() || DEFAULT_PHONE_COUNTRY) as CountryCode;

  let accepted = '';
  for (const digit of digits) {
    const candidate = `${accepted}${digit}`;
    const status = validatePhoneNumberLength(candidate, iso);
    if (status === 'TOO_LONG') break;
    accepted = candidate;
  }
  return accepted || digits.slice(0, 15);
}

export function parsePhoneInputValue(value?: string | null): {
  country: CountryCode;
  nationalNumber: string;
  e164: string;
} {
  const raw = value?.trim() ?? '';
  if (!raw) {
    return { country: DEFAULT_PHONE_COUNTRY, nationalNumber: '', e164: '' };
  }

  const parsed = parsePhoneNumberFromString(raw);
  if (parsed) {
    return {
      country: parsed.country ?? DEFAULT_PHONE_COUNTRY,
      nationalNumber: parsed.nationalNumber,
      e164: parsed.number,
    };
  }

  return {
    country: DEFAULT_PHONE_COUNTRY,
    nationalNumber: raw.replace(/[^\d]/g, ''),
    e164: '',
  };
}

export interface PhoneNumberInputProps {
  value: string;
  onChange: (e164: string) => void;
  error?: string;
  label?: string | false;
  showIcon?: boolean;
  showE164Hint?: boolean;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  /**
   * ISO country code (e.g. "IN") from geo country list.
   * When set, dial code is forced and the country picker is read-only.
   */
  lockedCountry?: string | null;
  onBlur?: () => void;
  className?: string;
  controlClassName?: string;
  inputClassName?: string;
}

function asCountryCode(code?: string | null): CountryCode | null {
  if (!code) return null;
  const upper = code.trim().toUpperCase();
  return getCountries().includes(upper as CountryCode) ? (upper as CountryCode) : null;
}

export function PhoneNumberInput({
  value,
  onChange,
  error,
  label = 'Mobile Number',
  showIcon = true,
  showE164Hint = false,
  id,
  placeholder = '9876543210',
  disabled = false,
  lockedCountry = null,
  onBlur,
  className,
  controlClassName,
  inputClassName,
}: PhoneNumberInputProps) {
  const parsedValue = useMemo(() => parsePhoneInputValue(value), [value]);
  const locked = asCountryCode(lockedCountry);
  const [country, setCountry] = useState<CountryCode>(locked ?? parsedValue.country);
  const [nationalNumber, setNationalNumber] = useState(parsedValue.nationalNumber);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const [mounted, setMounted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const countryLocked = Boolean(locked);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setNationalNumber(parsedValue.nationalNumber);
    if (!locked) {
      setCountry(parsedValue.country);
    }
  }, [parsedValue.country, parsedValue.nationalNumber, locked]);

  // Geo country selection drives dial code + rebuilds E.164.
  useEffect(() => {
    if (!locked) return;
    setCountry(locked);
    setOpen(false);
    setQuery('');
    const next = toE164Phone(nationalNumber, locked);
    if (next !== value) {
      onChange(next);
    }
    // Only react to locked-country changes; national digits stay as typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked]);

  const selected = COUNTRY_OPTIONS.find((o) => o.country === country) ?? COUNTRY_OPTIONS[0];
  const filtered = query.trim()
    ? COUNTRY_OPTIONS.filter((o) => o.search.includes(query.trim().toLowerCase()))
    : COUNTRY_OPTIONS;

  const emitChange = (nextCountry: CountryCode, nextNationalNumber: string) => {
    const resolvedCountry = locked ?? nextCountry;
    const clamped = clampNationalPhoneDigits(nextNationalNumber, resolvedCountry);
    setCountry(resolvedCountry);
    setNationalNumber(clamped);
    onChange(toE164Phone(clamped, resolvedCountry));
  };

  const updateMenuPosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportPadding = 8;
    const estimatedHeight = 280;
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
    const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const left = Math.min(
      Math.max(viewportPadding, rect.left),
      window.innerWidth - DROPDOWN_WIDTH - viewportPadding,
    );

    setMenuStyle({
      position: 'fixed',
      left,
      width: DROPDOWN_WIDTH,
      zIndex: 10000,
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + DROPDOWN_GAP, top: 'auto' }
        : { top: rect.bottom + DROPDOWN_GAP, bottom: 'auto' }),
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
      setQuery('');
    };

    const onReposition = () => updateMenuPosition();

    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open]);

  const dropdown =
    open && !disabled && !countryLocked && mounted
      ? createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-600 dark:bg-gray-800"
          >
            <div className="border-b border-gray-100 p-2 dark:border-gray-700">
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country"
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="max-h-56 overflow-y-auto">
              {filtered.map((option) => (
                <button
                  key={option.country}
                  type="button"
                  onClick={() => {
                    emitChange(option.country, nationalNumber);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-sky-50 dark:hover:bg-gray-700 ${
                    option.country === country ? 'bg-sky-50 dark:bg-gray-700/80' : ''
                  }`}
                >
                  <img
                    src={getFlagUrl(option.country)}
                    alt=""
                    className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover shadow-sm"
                  />
                  <span className="flex-1 truncate text-gray-700 dark:text-gray-200">
                    {option.name}
                  </span>
                  <span className="shrink-0 text-gray-500 dark:text-gray-400">
                    {option.dialCode}
                  </span>
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="px-3 py-4 text-center text-sm text-gray-400">No countries found</p>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className={className ?? 'space-y-1'}>
      {label !== false && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          {showIcon && (
            <span className="mr-1.5 inline-flex align-middle text-blue-500">
              <Phone className="h-4 w-4" />
            </span>
          )}
          {label}
        </label>
      )}

      <div
        className={
          controlClassName ??
          `flex rounded-xl border bg-white transition-all duration-200 focus-within:border-transparent focus-within:ring-2 focus-within:ring-blue-400 dark:bg-gray-700 ${
            error
              ? 'border-red-400 bg-red-50 dark:bg-red-900/20'
              : 'border-gray-200 dark:border-gray-600'
          }`
        }
      >
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled || countryLocked}
          onClick={() => {
            if (countryLocked) return;
            setOpen((v) => !v);
          }}
          className={`flex h-full items-center gap-1.5 border-r border-gray-200 px-3 py-2.5 transition-colors dark:border-white/15 ${
            countryLocked
              ? 'cursor-default bg-gray-50 text-gray-600 dark:bg-gray-700/80 dark:text-gray-300'
              : 'hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-white/10'
          }`}
          aria-label={countryLocked ? 'Country code locked to selected country' : 'Select country code'}
          aria-expanded={open}
          aria-haspopup="listbox"
          title={countryLocked ? 'Country code follows the selected country' : undefined}
        >
          <img
            src={getFlagUrl(country)}
            alt=""
            className="h-3.5 w-5 rounded-[2px] object-cover shadow-sm"
          />
          <span className="whitespace-nowrap text-sm font-medium text-current opacity-90">
            {selected.dialCode}
          </span>
          {!countryLocked && (
            <ChevronDown
              className={`h-3.5 w-3.5 opacity-60 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          )}
        </button>

        <input
          id={id}
          type="tel"
          inputMode="numeric"
          disabled={disabled}
          value={nationalNumber}
          onChange={(e) => emitChange(country, e.target.value.replace(/[^\d]/g, ''))}
          onBlur={onBlur}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          className={
            inputClassName ??
            'min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm outline-none placeholder-gray-400 disabled:cursor-not-allowed disabled:opacity-60 dark:text-white dark:placeholder-gray-500'
          }
        />
      </div>

      {dropdown}

      {showE164Hint && value && !error && (
        <p className="text-[11px] text-gray-400 dark:text-gray-500">Will be sent as {value}</p>
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
