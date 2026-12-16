'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bot, GraduationCap, User, Mail, Lock, Eye, EyeOff, ChevronDown,
  School, Sun, Moon, KeyRound, UserRound, MapPin, BookOpen, Sparkles, Rocket, Lightbulb,
} from 'lucide-react';
import { PhoneNumberInput, getMobilePhoneError, parsePhoneInputValue, toE164Phone } from '../../ui/phone-number-input';
import { FullScreenLoader } from '../../ui/full-screen-loader';
import { useTheme } from '../../theme/ThemeProvider';
import { useToast } from '../../ui/toast';
import {
  fetchCities,
  fetchCountries,
  fetchStates,
  verifyPhoneNumber,
  type GeoCity,
  type GeoCountry,
  type GeoState,
} from './geo-api';
import robotHero from '../../../assets/login/Robot1.png';
import learningIcon from '../../../assets/login/learning-icon.svg';
import educationIcon from '../../../assets/login/education-icon.svg';
import certificateIcon from '../../../assets/login/certificate-icon.svg';
import cloudsIcon from '../../../assets/login/Clouds.png';
import cloud2Icon from '../../../assets/login/Cloud2.png';
import ellipseIcon from '../../../assets/login/Ellipse 933.png';
import edibotFace from '../../../assets/chatbot/edibot-face.png';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENDERS = ['Male', 'Female', 'Other'];
const GENDER_OPTIONS = GENDERS.map((g) => ({ value: g, label: g }));
const GRADE_OPTIONS = [
  { value: '6', label: 'Grade 6' },
  { value: '7', label: 'Grade 7' },
  { value: '8', label: 'Grade 8' },
  { value: '9', label: 'Grade 9' },
  { value: '10', label: 'Grade 10' },
  { value: '11', label: 'Grade 11' },
  { value: '12', label: 'Grade 12' },
] as const;

type Role = 'student' | 'teacher';
type Step = 'role' | 'student-path' | 'details';
type StudentJoinMode = 'choose' | 'enter-code' | 'independent';

/** Temporary: skip Student/Teacher choice. Teachers are created via school admin. Set true to restore. */
const SHOW_ROLE_SELECTION = false;
/** Temporary: skip "How are you joining?" and go straight to Enter class code. Set true to restore the choice screen. */
const SHOW_STUDENT_JOIN_CHOICE = false;

export interface ClassCodeLookupResult {
  valid: boolean;
  school: {
    id: string;
    name: string;
    city?: string;
    district?: string;
    state?: string;
    country?: string;
  };
  classroom: {
    id: string;
    name: string;
    grade: number;
    section?: string;
    class_code: string;
  };
}

export interface RegisterScreenProps {
  onSuccess: () => void;
  onLogin: () => void;
  authService?: {
    register: (userData: any) => Promise<any>;
    lookupClassCode?: (code: string) => Promise<ClassCodeLookupResult>;
  };
  onRegistrationSuccess?: (email: string) => void;
}

/* ── Reusable mini-components ─────────────────────────────────────── */

interface InputFieldProps {
  icon?: React.ReactNode;
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  readOnly?: boolean;
}
/** Sentence-case placeholders — first letter always capital. */
function withCapitalPlaceholder(text?: string) {
  if (!text) return text;
  const trimmed = text.trimStart();
  if (!trimmed) return text;
  return text.slice(0, text.length - trimmed.length) + trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}
const InputField = ({ icon, label, type = 'text', placeholder, value, onChange, error, readOnly }: InputFieldProps) => (
  <div className="space-y-1">
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {icon && <span className="inline-flex mr-1.5 text-blue-500 align-middle">{icon}</span>}
      {label}
    </label>
    <input
      type={type}
      value={value}
      readOnly={readOnly}
      onChange={e => onChange(e.target.value)}
      placeholder={withCapitalPlaceholder(placeholder)}
      className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-white dark:bg-gray-700 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none transition-all duration-200
        focus:ring-2 focus:ring-blue-400 focus:border-transparent
        ${readOnly ? 'bg-gray-50 dark:bg-gray-700/80 text-gray-600 dark:text-gray-300 cursor-default' : ''}
        ${error ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-600'}`}
    />
    {error && <p className="text-red-500 text-xs">{error}</p>}
  </div>
);

interface PasswordFieldProps {
  label: string;
  placeholder?: string;
  value: string;
  show: boolean;
  onToggle: () => void;
  onChange: (v: string) => void;
  error?: string;
}
const PasswordField = ({ label, placeholder, value, show, onToggle, onChange, error }: PasswordFieldProps) => (
  <div className="space-y-1">
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      <span className="inline-flex mr-1.5 text-blue-500 align-middle"><Lock className="w-4 h-4" /></span>
      {label}
    </label>
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={withCapitalPlaceholder(placeholder)}
        className={`w-full px-4 py-2.5 pr-10 rounded-xl border text-sm bg-white dark:bg-gray-700 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none transition-all duration-200
          focus:ring-2 focus:ring-blue-400 focus:border-transparent
          ${error ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-600'}`}
      />
      <button type="button" onClick={onToggle} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
    {error && <p className="text-red-500 text-xs">{error}</p>}
  </div>
);

interface SelectFieldProps {
  icon?: React.ReactNode;
  label: string;
  options: Array<string | { value: string; label: string }>;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
}
const SelectField = ({ icon, label, options, value, onChange, error, placeholder }: SelectFieldProps) => (
  <div className="space-y-1">
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {icon && <span className="inline-flex mr-1.5 text-blue-500 align-middle">{icon}</span>}
      {label}
    </label>
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-white dark:bg-gray-700 dark:text-white outline-none transition-all duration-200
        focus:ring-2 focus:ring-blue-400 focus:border-transparent
        ${error ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-600'}`}
    >
      <option value="">{withCapitalPlaceholder(placeholder) ?? 'Select…'}</option>
      {options.map((o) => {
        const optValue = typeof o === 'string' ? o : o.value;
        const optLabel = typeof o === 'string' ? o : o.label;
        return (
          <option key={optValue} value={optValue}>
            {optLabel}
          </option>
        );
      })}
    </select>
    {error && <p className="text-red-500 text-xs">{error}</p>}
  </div>
);

interface GeoOption {
  value: string;
  label: string;
}

interface GeoSelectFieldProps {
  icon?: React.ReactNode;
  label: string;
  options: GeoOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  /** When false, hide the search box (short lists like Grade / Gender). Default true. */
  searchable?: boolean;
}

/** Searchable combobox — one control height; menu portals above the scroll card. */
const GeoSelectField = ({
  icon,
  label,
  options,
  value,
  onChange,
  error,
  placeholder,
  disabled,
  loading,
  searchable = true,
}: GeoSelectFieldProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const [mounted, setMounted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = options.find((opt) => opt.value === value);
  const filtered = useMemo(() => {
    if (!searchable) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, query, searchable]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateMenuPosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewportPadding = 8;
    const estimatedHeight = searchable ? 280 : 220;
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
    const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;

    setMenuStyle({
      position: 'fixed',
      left: rect.left,
      width: Math.max(rect.width, 220),
      zIndex: 10000,
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + 6, top: 'auto' }
        : { top: rect.bottom + 6, bottom: 'auto' }),
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    if (searchable) searchRef.current?.focus();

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
  }, [open, searchable]);

  const displayText = loading
    ? `Loading ${label.toLowerCase()}…`
    : selected?.label || withCapitalPlaceholder(placeholder) || `Select ${label.toLowerCase()}`;

  const menu =
    open && !disabled && !loading && mounted
      ? createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-600 dark:bg-gray-800"
          >
            {searchable ? (
              <div className="border-b border-gray-100 p-2 dark:border-gray-700">
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${label.toLowerCase()}…`}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>
            ) : null}
            <div className="max-h-52 overflow-y-auto overscroll-contain" role="listbox">
              {filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={opt.value === value}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`flex w-full px-3 py-2.5 text-left text-sm transition-colors hover:bg-sky-50 dark:hover:bg-gray-700 ${
                    opt.value === value
                      ? 'bg-sky-50 font-medium text-sky-700 dark:bg-gray-700/80 dark:text-sky-300'
                      : 'text-gray-700 dark:text-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="px-3 py-4 text-center text-sm text-gray-400">No matches found</p>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className="space-y-1.5">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        {icon && <span className="mr-1.5 inline-flex align-middle text-blue-500">{icon}</span>}
        {label}
      </label>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || loading}
        onClick={() => {
          if (disabled || loading) return;
          setOpen((v) => !v);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 py-2.5 text-left text-sm outline-none transition-all duration-200
          focus:ring-2 focus:ring-blue-400 focus:border-transparent
          disabled:cursor-not-allowed disabled:opacity-60 dark:bg-gray-700 dark:text-white
          ${error ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : 'border-gray-200 dark:border-gray-600'}
          ${open ? 'ring-2 ring-blue-400 border-transparent' : ''}`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span
          className={`truncate ${
            selected ? 'text-gray-800 dark:text-white' : 'text-gray-400 dark:text-gray-500'
          }`}
        >
          {displayText}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {menu}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
};

/* ── Main component ───────────────────────────────────────────────── */

export const RegisterScreen = ({ onSuccess, onLogin, authService, onRegistrationSuccess }: RegisterScreenProps) => {
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [step, setStep] = useState<Step>(SHOW_ROLE_SELECTION ? 'role' : 'student-path');
  const [role, setRole] = useState<Role | null>(SHOW_ROLE_SELECTION ? null : 'student');
  const [studentJoinMode, setStudentJoinMode] = useState<StudentJoinMode | null>(
    SHOW_ROLE_SELECTION ? null : 'enter-code',
  );
  const [classCode, setClassCode] = useState('');
  const [classCodeErr, setClassCodeErr] = useState('');
  const [classLookup, setClassLookup] = useState<ClassCodeLookupResult | null>(null);
  const [classCodeLoading, setClassCodeLoading] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [detailErr, setDetailErr] = useState<Record<string, string>>({});
  const [gender, setGender] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [grade, setGrade] = useState('');
  const [section, setSection] = useState('');
  const [schoolCity, setSchoolCity] = useState('');
  const [schoolState, setSchoolState] = useState('');
  const [schoolCountry, setSchoolCountry] = useState('');
  const [countryId, setCountryId] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [cityId, setCityId] = useState('');
  const [countries, setCountries] = useState<GeoCountry[]>([]);
  const [states, setStates] = useState<GeoState[]>([]);
  const [cities, setCities] = useState<GeoCity[]>([]);
  const [countriesLoading, setCountriesLoading] = useState(false);
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneVerifying, setPhoneVerifying] = useState(false);
  const [loading, setLoading] = useState(false);

  const needsClassCode = role === 'student' && studentJoinMode === 'enter-code';
  const isIndependentStudent = role === 'student' && studentJoinMode === 'independent';
  const needsLocationFields = needsClassCode || isIndependentStudent;
  const fullScreenLoading = loading || classCodeLoading;

  useEffect(() => {
    if (!needsLocationFields) return;
    let cancelled = false;
    setCountriesLoading(true);
    void fetchCountries()
      .then((list) => {
        if (!cancelled) setCountries(list);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        showToast({
          type: 'error',
          title: 'Could not load countries',
          message: error instanceof Error ? error.message : 'Please try again.',
        });
      })
      .finally(() => {
        if (!cancelled) setCountriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load when location fields are needed
  }, [needsLocationFields]);

  useEffect(() => {
    if (!needsLocationFields || !countryId) {
      setStates([]);
      return;
    }
    let cancelled = false;
    setStatesLoading(true);
    void fetchStates(countryId)
      .then((list) => {
        if (!cancelled) setStates(list);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setStates([]);
        showToast({
          type: 'error',
          title: 'Could not load states',
          message: error instanceof Error ? error.message : 'Please try again.',
        });
      })
      .finally(() => {
        if (!cancelled) setStatesLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countryId, needsLocationFields]);

  useEffect(() => {
    if (!needsLocationFields || !countryId || !stateCode) {
      setCities([]);
      return;
    }
    let cancelled = false;
    setCitiesLoading(true);
    void fetchCities(countryId, stateCode)
      .then((list) => {
        if (!cancelled) setCities(list);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCities([]);
        showToast({
          type: 'error',
          title: 'Could not load cities',
          message: error instanceof Error ? error.message : 'Please try again.',
        });
      })
      .finally(() => {
        if (!cancelled) setCitiesLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countryId, stateCode, needsLocationFields]);

  const countryOptions = useMemo(
    () => countries.map((c) => ({ value: c.id, label: c.name })),
    [countries],
  );
  const stateOptions = useMemo(
    () => states.map((s) => ({ value: s.stateCode, label: s.name })),
    [states],
  );
  const cityOptions = useMemo(
    () => cities.map((c) => ({ value: c.id, label: c.name })),
    [cities],
  );

  const resetGeoSelection = () => {
    setCountryId('');
    setStateCode('');
    setCityId('');
    setSchoolCountry('');
    setSchoolState('');
    setSchoolCity('');
    setStates([]);
    setCities([]);
    setPhoneVerified(false);
  };

  const resolvePhoneCountryCode = (): string => {
    if (countryId.trim()) return countryId.trim().toUpperCase();
    const parts = parsePhoneInputValue(phone);
    return (parts.country || 'IN').toUpperCase();
  };

  const validatePhoneLocally = (nextPhone = phone): string | null => {
    if (needsLocationFields && !countryId.trim()) {
      return 'Select country first';
    }
    const countryCode = resolvePhoneCountryCode();
    const parts = parsePhoneInputValue(nextPhone);
    return getMobilePhoneError(parts.nationalNumber || nextPhone, countryCode);
  };

  const runPhoneVerification = async (): Promise<boolean> => {
    const localError = validatePhoneLocally();
    if (localError) {
      setDetailErr((p) => ({
        ...p,
        phone: localError,
        ...(localError === 'Select country first' ? { schoolCountry: p.schoolCountry || 'Required' } : {}),
      }));
      setPhoneVerified(false);
      return false;
    }

    const parts = parsePhoneInputValue(phone);
    const nationalNumber = parts.nationalNumber.replace(/[^\d]/g, '');
    const countryCode = resolvePhoneCountryCode();
    const rebuilt = toE164Phone(nationalNumber, countryCode);
    if (rebuilt && rebuilt !== phone) {
      setPhone(rebuilt);
    }

    setPhoneVerifying(true);
    try {
      await verifyPhoneNumber({
        countryCode,
        phoneNumber: nationalNumber,
      });
      setPhoneVerified(true);
      setDetailErr((p) => ({ ...p, phone: '' }));
      return true;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Phone number verification failed.';
      setPhoneVerified(false);
      setDetailErr((p) => ({ ...p, phone: message }));
      return false;
    } finally {
      setPhoneVerifying(false);
    }
  };

  const handleCountryChange = (nextCountryId: string) => {
    const selected = countries.find((c) => c.id === nextCountryId);
    setCountryId(nextCountryId);
    setSchoolCountry(selected?.name ?? '');
    setStateCode('');
    setSchoolState('');
    setCityId('');
    setSchoolCity('');
    setStates([]);
    setCities([]);
    setPhoneVerified(false);
    setDetailErr((p) => ({ ...p, schoolCountry: '', schoolState: '', schoolCity: '', phone: '' }));
  };

  const handleStateChange = (nextStateCode: string) => {
    const selected = states.find((s) => s.stateCode === nextStateCode);
    setStateCode(nextStateCode);
    setSchoolState(selected?.name ?? '');
    setCityId('');
    setSchoolCity('');
    setCities([]);
    setDetailErr((p) => ({ ...p, schoolState: '', schoolCity: '' }));
  };

  const handleCityChange = (nextCityId: string) => {
    const selected = cities.find((c) => c.id === nextCityId);
    setCityId(nextCityId);
    setSchoolCity(selected?.name ?? '');
    setDetailErr((p) => ({ ...p, schoolCity: '' }));
  };

  const validateDetails = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Required';
    if (!email.trim()) e.email = 'Required';
    else if (!EMAIL_REGEX.test(email)) e.email = 'Invalid email';
    if (!phone.trim()) e.phone = 'Mobile number is required';
    else {
      const phoneError = validatePhoneLocally(phone);
      if (phoneError) e.phone = phoneError;
    }
    if (!gender) e.gender = 'Required';
    if (!password) e.password = 'Required';
    else if (password.length < 8) e.password = 'Min 8 characters';
    else if (!/(?=.*[a-z])/.test(password)) e.password = 'Must contain lowercase letter';
    else if (!/(?=.*[A-Z])/.test(password)) e.password = 'Must contain uppercase letter';
    else if (!/(?=.*\d)/.test(password)) e.password = 'Must contain a number';
    else if (!/(?=.*[@$!%*?&])/.test(password)) e.password = 'Must contain special character (@$!%*?&)';
    if (role === 'teacher' && !schoolCode.trim()) e.schoolCode = 'Please enter school code';
    if (needsClassCode && !classCode.trim()) e.classCode = 'Please enter class code';
    if (needsLocationFields) {
      if (!countryId.trim() || !schoolCountry.trim()) e.schoolCountry = 'Required';
      if (!stateCode.trim() || !schoolState.trim()) e.schoolState = 'Required';
      if (!cityId.trim() || !schoolCity.trim()) e.schoolCity = 'Required';
    }
    if (isIndependentStudent) {
      if (!schoolName.trim()) e.schoolName = 'Required';
      if (!grade.trim()) e.grade = 'Required';
    }
    setDetailErr(e);
    return !Object.keys(e).length;
  };

  const handleClassCodeSubmit = async () => {
    if (!classCode.trim()) {
      setClassCodeErr('Please enter class code');
      return;
    }
    if (!authService?.lookupClassCode) {
      setClassCodeErr('Class code lookup is unavailable');
      return;
    }

    setClassCodeLoading(true);
    setClassCodeErr('');
    try {
      const data = await authService.lookupClassCode(classCode.trim());
      setClassLookup(data);
      setClassCode(data.classroom.class_code || classCode.trim());
      setSchoolName(data.school.name || '');
      setGrade(data.classroom.grade != null ? String(data.classroom.grade) : '');
      setSection(data.classroom.section || '');
      // Same as independent join: student picks Country → State → City (no school geo prefills).
      setCountryId('');
      setStateCode('');
      setCityId('');
      setStates([]);
      setCities([]);
      setSchoolCity('');
      setSchoolState('');
      setSchoolCountry('');
      setPhoneVerified(false);
      showToast({
        type: 'success',
        title: 'Class code verified',
        message: data.classroom.name || 'Class details loaded.',
      });
      setStep('details');
    } catch (error: any) {
      setClassLookup(null);
      setClassCodeErr(error?.message || 'Invalid class code');
      showToast({
        type: 'error',
        title: 'Invalid class code',
        message: error?.message || 'Could not find this class code.',
      });
    } finally {
      setClassCodeLoading(false);
    }
  };

  const handleBackFromDetails = () => {
    if (role === 'student') {
      if (studentJoinMode === 'enter-code' || !SHOW_ROLE_SELECTION) {
        setStudentJoinMode('enter-code');
        setStep('student-path');
        return;
      }
      if (SHOW_STUDENT_JOIN_CHOICE) {
        setStudentJoinMode('choose');
        setStep('student-path');
        return;
      }
      setStudentJoinMode(null);
      setStep('role');
      return;
    }
    setStep(SHOW_ROLE_SELECTION ? 'role' : 'student-path');
  };

  const handleProfileNext = async () => {
    if (!validateDetails()) return;

    if (!authService) {
      console.error('No authService provided');
      return;
    }

    setLoading(true);

    try {
      const phoneOk = phoneVerified || (await runPhoneVerification());
      if (!phoneOk) {
        setLoading(false);
        return;
      }

      const userData: Record<string, unknown> = {
        name,
        email,
        password,
        phone,
        gender,
        role,
      };

      if (role === 'student' && needsClassCode) {
        userData.class_code = classCode.trim();
        if (classLookup?.school?.id) userData.school_id = classLookup.school.id;
        if (classLookup?.classroom?.id) userData.classroom_id = classLookup.classroom.id;
        if (grade) userData.grade = Number(grade) || grade;
        if (section) userData.section = section;
        if (schoolCity) userData.city = schoolCity;
        if (schoolState) userData.state = schoolState;
        if (schoolCountry) userData.country = schoolCountry;
      }
      if (isIndependentStudent) {
        userData.is_independent_learner = true;
        if (schoolName.trim()) userData.school_name = schoolName.trim();
        if (grade.trim()) userData.grade = Number(grade) || grade.trim();
        if (schoolCity.trim()) userData.city = schoolCity.trim();
        if (schoolState.trim()) userData.state = schoolState.trim();
        if (schoolCountry.trim()) userData.country = schoolCountry.trim();
      }
      if (role === 'teacher' && schoolCode.trim()) {
        userData.school_code = schoolCode.trim();
      }

      const response = await authService.register(userData);
      console.log('Registration successful:', response);

      showToast({
        type: 'success',
        title: 'Registration Successful!',
        message: 'Please check your email for the OTP to verify your account.',
      });

      onRegistrationSuccess?.(email);
    } catch (error: any) {
      console.error('Registration error:', error);
      showToast({
        type: 'error',
        title: 'Registration Failed',
        message: error.message || 'Registration failed. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const btnBack = 'flex-1 px-4 py-2.5 rounded-xl border-2 border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-medium text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-all';
  const btnOrange = 'flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold text-sm hover:from-orange-600 hover:to-orange-700 transition-all shadow-lg shadow-orange-200 dark:shadow-orange-900/30 flex items-center justify-center gap-2';

  return (
    <div className="h-screen bg-gradient-to-br from-sky-50 via-cyan-50 to-orange-50 dark:from-gray-900 dark:via-slate-900 dark:to-gray-900 flex relative overflow-hidden">
      <FullScreenLoader open={fullScreenLoading} />

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <img src={ellipseIcon.src} alt="" className="absolute left-[8%] top-10 h-[560px] w-[560px] max-w-none object-contain opacity-45 dark:opacity-20 animate-reg-breathe" />
        <img src={cloudsIcon.src} alt="" className="reg-cloud reg-cloud-a" />
        <img src={cloud2Icon.src} alt="" className="reg-cloud reg-cloud-b" />
        <img src={cloudsIcon.src} alt="" className="reg-cloud reg-cloud-c" />
      </div>

      <button onClick={toggleTheme} title="Toggle Theme"
        className="absolute top-4 right-4 z-20 p-3 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-all duration-300 hover:scale-110 dark:bg-gray-800/20">
        {theme === 'light'
          ? <Moon className="w-5 h-5 text-gray-700" />
          : <Sun className="w-5 h-5 text-yellow-500" />}
      </button>

      {/* Left brand stage — unique Edibot composition */}
      <aside className="hidden lg:flex lg:w-[48%] relative z-10 flex-col justify-between px-10 xl:px-14 py-10 overflow-hidden">
        {/* Brand copy */}
        <div className="relative z-20 max-w-lg pt-4">
          <div className="inline-flex items-center gap-3 mb-6 rounded-full bg-white/70 dark:bg-gray-800/70 backdrop-blur-md border border-white/80 dark:border-gray-700/80 pl-1.5 pr-4 py-1.5 shadow-sm">
            <img
              src={edibotFace.src}
              alt="Edibot"
              className="w-10 h-10 rounded-full object-cover ring-2 ring-sky-200 dark:ring-sky-800"
            />
            <div className="leading-tight">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-400">Edibot is ready</p>
              <p className="text-sm text-gray-600 dark:text-gray-300">Your STEM learning buddy</p>
            </div>
          </div>

          <h1 className="text-[2.75rem] xl:text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white leading-[1.1] mb-3">
            Join{' '}
            <span className="bg-gradient-to-r from-sky-500 via-cyan-500 to-orange-400 bg-clip-text text-transparent">
              Edinnoverse
            </span>
          </h1>
        </div>

        {/* Hero stage: robot + orbiting icons + tagline points */}
        <div className="relative z-10 flex-1 min-h-[340px] mt-6">
          {/* Soft stage glow */}
          <div className="absolute left-1/2 bottom-8 -translate-x-1/2 w-[78%] h-24 rounded-[100%] bg-sky-300/30 dark:bg-sky-500/10 blur-2xl" />

          <img
            src={robotHero.src}
            alt="Edibot"
            className="absolute left-[-4%] bottom-0 w-[min(420px,92%)] max-w-none object-contain drop-shadow-2xl animate-reg-robot select-none pointer-events-none"
          />

          {/* Orbiting STEM icons */}
          <img
            src={learningIcon.src}
            alt=""
            className="absolute left-[58%] top-[8%] h-14 w-14 object-contain drop-shadow-xl animate-reg-icon"
          />
          <img
            src={educationIcon.src}
            alt=""
            className="absolute left-[72%] top-[38%] h-12 w-12 object-contain drop-shadow-xl animate-reg-icon-delayed"
          />
          <img
            src={certificateIcon.src}
            alt=""
            className="absolute left-[52%] top-[58%] h-11 w-11 object-contain drop-shadow-xl animate-reg-icon-slow"
          />

          {/* Tagline as points — card style */}
          <div className="absolute right-0 top-[12%] xl:right-2 w-[220px] xl:w-[250px] space-y-2.5">
            <div className="flex items-center gap-2.5 rounded-2xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-md border border-white dark:border-gray-700 px-3 py-2.5 shadow-lg shadow-sky-100/60 dark:shadow-none animate-reg-chip">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-900/50 dark:text-sky-300">
                <Rocket className="w-4 h-4" />
              </span>
              <span className="text-xs font-medium text-gray-700 dark:text-gray-200 leading-snug">
                Build projects
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-md border border-white dark:border-gray-700 px-3 py-2.5 shadow-lg shadow-orange-100/60 dark:shadow-none animate-reg-chip" style={{ animationDelay: '0.35s' }}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600 dark:bg-orange-900/50 dark:text-orange-300">
                <Lightbulb className="w-4 h-4" />
              </span>
              <span className="text-xs font-medium text-gray-700 dark:text-gray-200 leading-snug">
                Explore science
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-md border border-white dark:border-gray-700 px-3 py-2.5 shadow-lg shadow-amber-100/60 dark:shadow-none animate-reg-chip" style={{ animationDelay: '0.7s' }}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-300">
                <Sparkles className="w-4 h-4" />
              </span>
              <span className="text-xs font-medium text-gray-700 dark:text-gray-200 leading-snug">
                Learn with Edibot by your side
              </span>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex flex-1 min-h-0 items-center justify-center p-3 sm:p-6 relative z-10 overflow-hidden">
        <div className="bg-white/90 backdrop-blur-md rounded-3xl shadow-2xl p-5 sm:p-7 w-full max-w-lg border border-white/20 dark:bg-gray-800/90 dark:border-gray-700/50 max-h-full overflow-y-auto overscroll-contain">

            <div className="flex lg:hidden items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
            <img
              src={edibotFace.src}
              alt="Edibot"
              className="w-11 h-11 rounded-full object-cover shadow-md ring-2 ring-sky-100 dark:ring-sky-900"
            />
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-white">Join Edinnoverse</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Edibot is ready to guide you</p>
            </div>
          </div>

          {/* ── Step 1: Role ── */}
          {SHOW_ROLE_SELECTION && step === 'role' && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-1">
                  Hello there! 👋
                </h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">Who are you joining as?</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setRole('student');
                    setStudentJoinMode(SHOW_STUDENT_JOIN_CHOICE ? 'choose' : 'enter-code');
                    setClassCode('');
                    setClassCodeErr('');
                    setClassLookup(null);
                    setSchoolName('');
                    setGrade('');
                    setSection('');
                    resetGeoSelection();
                    setStep('student-path');
                  }}
                  className="group flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-blue-100 dark:border-blue-900/40 hover:border-blue-400 hover:shadow-xl hover:shadow-blue-100/50 dark:hover:shadow-blue-900/30 transition-all duration-300 hover:scale-105 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 dark:shadow-blue-900/40 group-hover:rotate-6 transition-transform duration-300">
                    <Bot className="w-9 h-9 text-white" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-gray-800 dark:text-white">Student</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Learn & Explore</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRole('teacher');
                    setStudentJoinMode(null);
                    setClassCode('');
                    setStep('details');
                  }}
                  className="group flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-purple-100 dark:border-purple-900/40 hover:border-purple-400 hover:shadow-xl hover:shadow-purple-100/50 dark:hover:shadow-purple-900/30 transition-all duration-300 hover:scale-105 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-200 dark:shadow-purple-900/40 group-hover:rotate-6 transition-transform duration-300">
                    <GraduationCap className="w-9 h-9 text-white" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-gray-800 dark:text-white">Teacher</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Guide & Inspire</p>
                  </div>
                </button>
              </div>

              <div className="text-center pt-2 border-t border-gray-100 dark:border-gray-700">
                <span className="text-gray-500 dark:text-gray-400 text-sm">Already a user? </span>
                <button type="button" onClick={onLogin} className="text-orange-500 hover:text-orange-600 font-semibold text-sm">
                  Login here
                </button>
              </div>
            </div>
          )}

          {/* ── Step 1b: Student path ── */}
          {step === 'student-path' && (
            <div className="space-y-6">
              {SHOW_STUDENT_JOIN_CHOICE && studentJoinMode !== 'enter-code' ? (
                <>
                  <div className="text-center">
                    <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-1">
                      How are you joining?
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                      Choose a class code or join independently
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setStudentJoinMode('enter-code');
                        setClassCodeErr('');
                      }}
                      className="group flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-blue-100 dark:border-blue-900/40 hover:border-blue-400 hover:shadow-xl hover:shadow-blue-100/50 dark:hover:shadow-blue-900/30 transition-all duration-300 hover:scale-105 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20">
                      <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 dark:shadow-blue-900/40 group-hover:rotate-6 transition-transform duration-300">
                        <KeyRound className="w-9 h-9 text-white" />
                      </div>
                      <div className="text-center">
                        <p className="font-bold text-gray-800 dark:text-white">I have a class code</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Join your classroom</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStudentJoinMode('independent');
                        setClassCode('');
                        setClassCodeErr('');
                        setClassLookup(null);
                        setSchoolName('');
                        setGrade('');
                        setSection('');
                        resetGeoSelection();
                        setStep('details');
                      }}
                      className="group flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-orange-100 dark:border-orange-900/40 hover:border-orange-400 hover:shadow-xl hover:shadow-orange-100/50 dark:hover:shadow-orange-900/30 transition-all duration-300 hover:scale-105 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20">
                      <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-200 dark:shadow-orange-900/40 group-hover:rotate-6 transition-transform duration-300">
                        <UserRound className="w-9 h-9 text-white" />
                      </div>
                      <div className="text-center">
                        <p className="font-bold text-gray-800 dark:text-white">I do not have a class code</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Learn on your own</p>
                      </div>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRole(null);
                      setStudentJoinMode(null);
                      setStep('role');
                    }}
                    className={btnBack}
                  >
                    ← Back
                  </button>
                </>
              ) : (
                <>
                  <div className="text-center">
                    <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-1">
                      Enter your class code
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                      Ask your teacher for the classroom code
                    </p>
                  </div>

                  <InputField
                    icon={<KeyRound className="w-4 h-4" />}
                    label="Class Code"
                    placeholder="E.g. CLS6A2026"
                    value={classCode}
                    onChange={v => {
                      setClassCode(v);
                      setClassCodeErr('');
                    }}
                    error={classCodeErr}
                  />

                  <div className="flex gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (SHOW_STUDENT_JOIN_CHOICE) {
                          setStudentJoinMode('choose');
                          setClassCodeErr('');
                          return;
                        }
                        if (SHOW_ROLE_SELECTION) {
                          setRole(null);
                          setStudentJoinMode(null);
                          setClassCode('');
                          setClassCodeErr('');
                          setStep('role');
                          return;
                        }
                        onLogin();
                      }}
                      className={btnBack}
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      onClick={handleClassCodeSubmit}
                      disabled={classCodeLoading}
                      className={btnOrange}
                    >
                      Submit
                    </button>
                  </div>

                  {!SHOW_ROLE_SELECTION ? (
                    <div className="text-center pt-2 border-t border-gray-100 dark:border-gray-700">
                      <span className="text-gray-500 dark:text-gray-400 text-sm">Already a user? </span>
                      <button type="button" onClick={onLogin} className="text-orange-500 hover:text-orange-600 font-semibold text-sm">
                        Login here
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          )}

          {/* ── Step 2: Details ── */}
          {step === 'details' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-3">
                  {role === 'student' ? '🎒 Student Details' : '👩‍🏫 Educator Details'}
                </h2>
              </div>
              <InputField icon={<User className="w-4 h-4" />} label="Full Name" placeholder="Your Full Name" value={name} onChange={v => { setName(v); setDetailErr(p => ({ ...p, name: '' })); }} error={detailErr.name} />
              <InputField icon={<Mail className="w-4 h-4" />} label="Email" type="email" placeholder="You@example.com" value={email} onChange={v => { setEmail(v); setDetailErr(p => ({ ...p, email: '' })); }} error={detailErr.email} />
              <GeoSelectField
                icon={<User className="w-4 h-4" />}
                label="Gender"
                placeholder="Select Gender"
                options={GENDER_OPTIONS}
                value={gender}
                onChange={v => { setGender(v); setDetailErr(p => ({ ...p, gender: '' })); }}
                error={detailErr.gender}
                searchable={false}
              />

              {needsLocationFields && (
                <div className="space-y-3 rounded-2xl border border-sky-100 bg-sky-50/50 p-3.5 dark:border-sky-900/40 dark:bg-sky-950/20">
                  <p className="text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">
                    Location
                  </p>
                  <GeoSelectField
                    icon={<MapPin className="w-4 h-4" />}
                    label="Country"
                    placeholder="Select Country"
                    options={countryOptions}
                    value={countryId}
                    onChange={handleCountryChange}
                    error={detailErr.schoolCountry}
                    loading={countriesLoading}
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <GeoSelectField
                      icon={<MapPin className="w-4 h-4" />}
                      label="State"
                      placeholder={countryId ? 'Select State' : 'Select Country First'}
                      options={stateOptions}
                      value={stateCode}
                      onChange={handleStateChange}
                      error={detailErr.schoolState}
                      disabled={!countryId}
                      loading={statesLoading}
                    />
                    <GeoSelectField
                      icon={<MapPin className="w-4 h-4" />}
                      label="City"
                      placeholder={stateCode ? 'Select City' : 'Select State First'}
                      options={cityOptions}
                      value={cityId}
                      onChange={handleCityChange}
                      error={detailErr.schoolCity}
                      disabled={!stateCode}
                      loading={citiesLoading}
                    />
                  </div>
                </div>
              )}

              {isIndependentStudent && (
                <GeoSelectField
                  icon={<BookOpen className="w-4 h-4" />}
                  label="Grade"
                  placeholder="Select Grade"
                  options={[...GRADE_OPTIONS]}
                  value={grade}
                  onChange={v => { setGrade(v); setDetailErr(p => ({ ...p, grade: '' })); }}
                  error={detailErr.grade}
                  searchable={false}
                />
              )}

              {needsClassCode && (
                <div className="grid grid-cols-3 gap-3">
                  <InputField
                    icon={<KeyRound className="w-4 h-4" />}
                    label="Class Code"
                    value={classCode}
                    readOnly
                    onChange={() => undefined}
                    error={detailErr.classCode}
                  />
                  <InputField
                    icon={<BookOpen className="w-4 h-4" />}
                    label="Grade"
                    value={grade ? `Grade ${grade}` : ''}
                    readOnly
                    onChange={() => undefined}
                  />
                  <InputField
                    icon={<User className="w-4 h-4" />}
                    label="Section"
                    value={section}
                    readOnly
                    onChange={() => undefined}
                  />
                </div>
              )}

              <PhoneNumberInput
                value={phone}
                lockedCountry={needsLocationFields ? countryId || null : null}
                onChange={(v) => {
                  setPhone(v);
                  setPhoneVerified(false);
                  const parts = parsePhoneInputValue(v);
                  // Validate once the user has started typing a full-ish number.
                  if (!parts.nationalNumber) {
                    setDetailErr((p) => ({ ...p, phone: '' }));
                    return;
                  }
                  const countryCode = countryId || parts.country;
                  const error = getMobilePhoneError(parts.nationalNumber, countryCode);
                  // Only show length/format errors while typing; keep soft until blur for TOO_SHORT.
                  if (error && error !== 'Mobile number is too short') {
                    setDetailErr((p) => ({ ...p, phone: error }));
                  } else {
                    setDetailErr((p) => ({ ...p, phone: '' }));
                  }
                }}
                onBlur={() => {
                  const localError = validatePhoneLocally();
                  if (localError) {
                    setDetailErr((p) => ({ ...p, phone: localError }));
                    setPhoneVerified(false);
                    return;
                  }
                  void runPhoneVerification();
                }}
                error={detailErr.phone}
                disabled={phoneVerifying || (needsLocationFields && !countryId)}
                showE164Hint
              />
              {needsLocationFields && !countryId && (
                <p className="-mt-2 text-xs text-gray-400">Select a country to set the mobile country code.</p>
              )}
              {phoneVerifying && (
                <p className="-mt-2 text-xs text-sky-600 dark:text-sky-400">Verifying mobile number…</p>
              )}
              {!phoneVerifying && phoneVerified && !detailErr.phone && (
                <p className="-mt-2 text-xs text-emerald-600 dark:text-emerald-400">Mobile number verified</p>
              )}

              <PasswordField label="Password" placeholder="Min 8 chars, with uppercase, lowercase, number & special char" value={password} show={showPass} onToggle={() => setShowPass(s => !s)} onChange={v => { setPass(v); setDetailErr(p => ({ ...p, password: '' })); }} error={detailErr.password} />

              {isIndependentStudent && (
                <InputField
                  icon={<School className="w-4 h-4" />}
                  label="School"
                  placeholder="Your School Name"
                  value={schoolName}
                  onChange={v => { setSchoolName(v); setDetailErr(p => ({ ...p, schoolName: '' })); }}
                  error={detailErr.schoolName}
                />
              )}

              {needsClassCode && (
                <InputField
                  icon={<School className="w-4 h-4" />}
                  label="School"
                  value={schoolName}
                  readOnly
                  onChange={() => undefined}
                />
              )}

              {role === 'teacher' && (
                <InputField icon={<School className="w-4 h-4" />} label="School Code" placeholder="Enter your school code" value={schoolCode} onChange={v => { setSchoolCode(v); setDetailErr(p => ({ ...p, schoolCode: '' })); }} error={detailErr.schoolCode} />
              )}

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={handleBackFromDetails} className={btnBack}>← Back</button>
                <button type="button" onClick={handleProfileNext} disabled={loading} className={btnOrange}>
                  {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  Register 🚀
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .reg-cloud { position:absolute; width:180px; height:auto; object-fit:contain; filter:drop-shadow(0 14px 18px rgba(255,255,255,0.22)); animation:reg-drift 10s ease-in-out infinite; }
        .reg-cloud-a { left:40px; top:70px; }
        .reg-cloud-b { left:18%; top:120px; width:150px; animation-delay:-3s; }
        .reg-cloud-c { left:8%; bottom:80px; width:140px; animation-delay:-6s; }
        .animate-reg-breathe { animation:reg-breathe 7s ease-in-out infinite; }
        .animate-reg-robot { animation:reg-robot 5s ease-in-out infinite; }
        .animate-reg-icon { animation:reg-icon-float 4s ease-in-out infinite; }
        .animate-reg-icon-delayed { animation:reg-icon-float 4.8s ease-in-out infinite; animation-delay:-1.2s; }
        .animate-reg-icon-slow { animation:reg-icon-float 5.6s ease-in-out infinite; animation-delay:-2.4s; }
        .animate-reg-chip { animation:reg-chip 4.5s ease-in-out infinite; }
        @keyframes reg-breathe { 0%,100%{transform:scale(1);opacity:.45} 50%{transform:scale(1.04);opacity:.65} }
        @keyframes reg-robot { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
        @keyframes reg-icon-float { 0%,100%{transform:translateY(0) rotate(0deg)} 50%{transform:translateY(-10px) rotate(5deg)} }
        @keyframes reg-chip { 0%,100%{transform:translateX(0)} 50%{transform:translateX(6px)} }
        @keyframes reg-drift { 0%,100%{margin-left:0} 50%{margin-left:18px} }
      `}} />
    </div>
  );
};
