import React from 'react';
import { AuthBrandHeader, LanguageButton } from './AuthBrandHeader';

interface RegisterScreenProps {
  english: boolean;
  onToggleLanguage: () => void;
  username: string;
  onUsername: (v: string) => void;
  email: string;
  onEmail: (v: string) => void;
  password: string;
  onPassword: (v: string) => void;
  confirmPassword: string;
  onConfirmPassword: (v: string) => void;
  error: string;
  isLoading: boolean;
  onContinue: () => void;
  onGoToLogin: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  english,
  onToggleLanguage,
  username,
  onUsername,
  email,
  onEmail,
  password,
  onPassword,
  confirmPassword,
  onConfirmPassword,
  error,
  isLoading,
  onContinue,
  onGoToLogin,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onContinue();
  };

  return (
    <div
      className="flex min-h-screen w-full items-center justify-center px-6 py-10"
      style={{
        background: 'linear-gradient(180deg, #F0E5FF 0%, #FBF9FF 50%, #EDE4FF 100%)',
      }}
    >
      <div className="w-full max-w-[440px]">
        <LanguageButton english={english} onToggle={onToggleLanguage} />
        <AuthBrandHeader english={english} />
        <p className="mb-5 mt-2 text-center text-sm text-[#6E677D]">
          {english ? 'Create your account' : 'ساخت حساب کاربری'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
          <FormField
            id="reg-username"
            label={english ? 'Username' : 'نام کاربری'}
            value={username}
            onChange={onUsername}
            autoComplete="username"
          />
          <FormField
            id="reg-email"
            label={english ? 'Email' : 'ایمیل'}
            value={email}
            onChange={onEmail}
            type="email"
            autoComplete="email"
          />
          <FormField
            id="reg-password"
            label={english ? 'Password' : 'رمز عبور'}
            value={password}
            onChange={onPassword}
            type="password"
            autoComplete="new-password"
          />
          <FormField
            id="reg-confirm"
            label={english ? 'Confirm password' : 'تکرار رمز عبور'}
            value={confirmPassword}
            onChange={onConfirmPassword}
            type="password"
            autoComplete="new-password"
          />

          {error && (
            <p role="alert" className="pt-1 text-center text-sm font-medium text-[#B3261E]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="mt-4 min-h-[48px] w-full rounded-[14px] bg-[#7200D8] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#5E00B3] disabled:opacity-60"
          >
            {isLoading
              ? english
                ? 'Sending...'
                : 'در حال ارسال...'
              : english
                ? 'Continue to email verification'
                : 'ثبت‌نام و ارسال کد تأیید'}
          </button>
        </form>

        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={onGoToLogin}
            className="min-h-[44px] px-3 py-2 text-sm font-semibold text-[#7200D8] transition-colors hover:text-[#52009E]"
          >
            {english
              ? 'Already have an account? Sign in'
              : 'قبلاً حساب ساخته‌ای؟ ورود با آیدی'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface VerifyScreenProps {
  english: boolean;
  onToggleLanguage: () => void;
  email: string;
  code: string;
  onCodeChange: (v: string) => void;
  onBack: () => void;
  onVerify: () => void;
  isLoading: boolean;
  isVerified: boolean;
  onContinueToLogin: () => void;
  message: string;
}

export const VerifyScreen: React.FC<VerifyScreenProps> = ({
  english,
  onToggleLanguage,
  email,
  code,
  onCodeChange,
  onBack,
  onVerify,
  isLoading,
  isVerified,
  onContinueToLogin,
  message,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onVerify();
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F7FB] px-6 py-10">
      <div className="w-full max-w-[440px]">
        <LanguageButton english={english} onToggle={onToggleLanguage} />
        <div className="mt-4 text-center">
          <h1 className="text-[27px] font-bold text-[#190044]">
            {english ? 'Verify your email' : 'تأیید ایمیل'}
          </h1>
          <p className="mt-3.5 text-sm text-[#6E677D]">
            {english
              ? 'Enter the 6-digit code sent to:'
              : 'کد ۶ رقمی ارسال‌شده به این ایمیل را وارد کن:'}
          </p>
          <p className="mt-1 font-semibold text-[#7200D8]" dir="ltr">
            {email}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3" noValidate>
          <FormField
            id="verify-code"
            label={english ? '6-digit code' : 'کد ۶ رقمی'}
            value={code}
            onChange={(val) => onCodeChange(val.replace(/\D/g, '').slice(0, 6))}
            type="text"
            inputMode="numeric"
            disabled={isLoading || isVerified}
          />

          {message && (
            <p
              role="status"
              className={`pt-1 text-center text-sm font-medium ${
                isVerified ? 'text-[#16803C]' : 'text-[#B3261E]'
              }`}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || isVerified}
            className="min-h-[48px] w-full rounded-[14px] bg-[#7200D8] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#5E00B3] disabled:opacity-60"
          >
            {isLoading
              ? english
                ? 'Verifying...'
                : 'در حال بررسی...'
              : isVerified
                ? english
                  ? 'Verified'
                  : 'ایمیل تأیید شد'
                : english
                  ? 'Verify email'
                  : 'تأیید ایمیل'}
          </button>
        </form>

        {isVerified && (
          <button
            type="button"
            onClick={onContinueToLogin}
            className="mt-2.5 min-h-[48px] w-full rounded-[14px] bg-[#16803C] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#126630]"
          >
            {english ? 'Continue to login' : 'ادامه و ورود به حساب'}
          </button>
        )}

        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-3 py-2 text-sm font-semibold text-[#7200D8] hover:text-[#52009E]"
          >
            {english ? 'Back to registration' : 'بازگشت به ثبت‌نام'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface LoginScreenProps {
  english: boolean;
  onToggleLanguage: () => void;
  loginName: string;
  onLoginName: (v: string) => void;
  password: string;
  onPassword: (v: string) => void;
  isLoading: boolean;
  message: string;
  onLogin: () => void;
  onGoToRegister: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  english,
  onToggleLanguage,
  loginName,
  onLoginName,
  password,
  onPassword,
  isLoading,
  message,
  onLogin,
  onGoToRegister,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin();
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F7FB] px-6 py-10">
      <div className="w-full max-w-[440px]">
        <LanguageButton english={english} onToggle={onToggleLanguage} />
        <AuthBrandHeader english={english} />
        <p className="mb-5 mt-2 text-center text-sm text-[#6E677D]">
          {english ? 'Sign in to your account' : 'ورود به حساب کاربری'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
          <FormField
            id="login-name"
            label={english ? 'Your ID (username) or email' : 'آیدی / نام کاربری یا ایمیل'}
            value={loginName}
            onChange={onLoginName}
            type="text"
            autoComplete="username"
          />
          <FormField
            id="login-password"
            label={english ? 'Password' : 'رمز عبور'}
            value={password}
            onChange={onPassword}
            type="password"
            autoComplete="current-password"
          />

          {message && (
            <p role="alert" className="pt-1 text-center text-sm font-medium text-[#B3261E]">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="mt-4 min-h-[48px] w-full rounded-[14px] bg-[#7200D8] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#5E00B3] disabled:opacity-60"
          >
            {isLoading
              ? english
                ? 'Signing in...'
                : 'در حال ورود...'
              : english
                ? 'Sign in'
                : 'ورود'}
          </button>
        </form>

        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={onGoToRegister}
            className="min-h-[44px] px-3 py-2 text-sm font-semibold text-[#7200D8] hover:text-[#52009E]"
          >
            {english ? 'Create a new account' : 'ساخت حساب کاربری جدید'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface FormFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  disabled?: boolean;
}

const FormField: React.FC<FormFieldProps> = ({
  id,
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
  inputMode,
  disabled = false,
}) => {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block text-xs font-medium text-[#4A3E63]"
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        disabled={disabled}
        placeholder={label}
        className="min-h-[48px] w-full rounded-[13px] border border-[#D4CCE2] bg-white px-3.5 py-2.5 text-sm text-[#190044] placeholder-[#9B93AD] transition-colors focus:border-[#7200D8] focus:outline-none disabled:bg-[#F1EFF6]"
      />
    </div>
  );
};
