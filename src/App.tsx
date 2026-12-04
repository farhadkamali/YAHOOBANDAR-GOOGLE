import React, { useEffect, useState } from 'react';
import { ApiClient, extractTokenFromBody } from './lib/apiClient';
import { ProfileStore, SessionStore } from './lib/sessionStore';
import type { AppScreen } from './types';
import { LoginScreen, RegisterScreen, VerifyScreen } from './components/AuthScreens';
import { HomeScreen } from './components/HomeScreen';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const App: React.FC = () => {
  const [english, setEnglish] = useState<boolean>(() =>
    ProfileStore.getEnglishPreference()
  );
  const [sessionToken, setSessionToken] = useState<string | null>(() =>
    SessionStore.read()
  );
  const [screen, setScreen] = useState<AppScreen>(() =>
    SessionStore.read() ? 'home' : 'register'
  );

  // Registration & Verification state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  // Login state
  const [loginName, setLoginName] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    document.documentElement.dir = english ? 'ltr' : 'rtl';
    document.documentElement.lang = english ? 'en' : 'fa';
    ProfileStore.saveEnglishPreference(english);
  }, [english]);

  const toggleLanguage = () => setEnglish((prev) => !prev);

  const handleRegister = async () => {
    let validationErr = '';
    if (!username.trim()) {
      validationErr = english ? 'Enter a username' : 'نام کاربری را وارد کن';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      validationErr = english ? 'Enter a valid email' : 'ایمیل معتبر وارد کن';
    } else if (password.length < 8) {
      validationErr = english
        ? 'Password must be at least 8 characters'
        : 'رمز عبور باید حداقل ۸ کاراکتر باشد';
    } else if (password !== confirmPassword) {
      validationErr = english
        ? 'Passwords do not match'
        : 'تکرار رمز عبور مطابقت ندارد';
    }

    setError(validationErr);
    if (validationErr || isRegistering) return;

    setIsRegistering(true);
    try {
      const result = await ApiClient.register(
        username.trim(),
        email.trim(),
        password,
        confirmPassword
      );
      if (result.success) {
        setError('');
        setScreen('verify');
      } else {
        setError(
          result.message ||
            (english ? 'Registration failed' : 'ثبت‌نام ناموفق بود')
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Connection error'
            : 'خطا در اتصال به سرور'
      );
    } finally {
      setIsRegistering(false);
    }
  };

  const handleVerify = async () => {
    if (code.length !== 6) {
      setError(
        english ? 'Enter the 6-digit code' : 'کد تأیید باید ۶ رقم باشد'
      );
      return;
    }
    if (isVerifying || emailVerified) return;

    setIsVerifying(true);
    setError('');
    try {
      const result = await ApiClient.verifyEmail(email.trim(), code);
      if (result.success) {
        setEmailVerified(true);
        setError(
          result.message ||
            (english
              ? 'Email verified successfully.'
              : 'ایمیل با موفقیت تأیید شد.')
        );
      } else {
        setError(
          result.message ||
            (english
              ? 'Verification failed. Check the code and try again.'
              : 'تأیید ناموفق بود؛ کد را بررسی و دوباره تلاش کن.')
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Connection error'
            : 'خطا در اتصال به سرور'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleLogin = async () => {
    if (!loginName.trim() || !loginPassword) {
      setError(
        english
          ? 'Enter your username/email and password'
          : 'نام کاربری یا ایمیل و رمز عبور را وارد کن'
      );
      return;
    }
    if (isLoggingIn) return;

    setIsLoggingIn(true);
    setError('');
    try {
      const result = await ApiClient.login(loginName.trim(), loginPassword);
      const token = extractTokenFromBody(result.body);
      if (result.success && token) {
        SessionStore.save(token);
        setSessionToken(token);
        setLoginPassword('');
        setError('');
        setScreen('home');
      } else if (result.success) {
        setError(
          english
            ? 'The server confirmed login but returned no session token. The login API response must include token.'
            : 'سرور ورود را تأیید کرد اما توکن نشست نفرستاد؛ پاسخ login.php باید فیلد token داشته باشد.'
        );
      } else {
        setError(
          result.message ||
            (english
              ? 'Login failed. Check your details.'
              : 'ورود ناموفق بود؛ اطلاعات را بررسی کن.')
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Connection error'
            : 'خطا در اتصال به سرور'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    const tokenToRevoke = sessionToken ?? '';
    SessionStore.clear();
    setSessionToken(null);
    setLoginPassword('');
    setScreen('login');
    setError('');
    if (tokenToRevoke.trim().length > 0) {
      ApiClient.logout(tokenToRevoke).catch(() => {
        // Local session is already cleared.
      });
    }
  };

  if (screen === 'register') {
    return (
      <RegisterScreen
        english={english}
        onToggleLanguage={toggleLanguage}
        username={username}
        onUsername={setUsername}
        email={email}
        onEmail={setEmail}
        password={password}
        onPassword={setPassword}
        confirmPassword={confirmPassword}
        onConfirmPassword={setConfirmPassword}
        error={error}
        isLoading={isRegistering}
        onContinue={handleRegister}
        onGoToLogin={() => {
          setScreen('login');
          setLoginName('');
          setLoginPassword('');
          setError('');
        }}
      />
    );
  }

  if (screen === 'verify') {
    return (
      <VerifyScreen
        english={english}
        onToggleLanguage={toggleLanguage}
        email={email}
        code={code}
        onCodeChange={setCode}
        onBack={() => {
          setScreen('register');
          setError('');
          setCode('');
          setEmailVerified(false);
        }}
        onVerify={handleVerify}
        isLoading={isVerifying}
        isVerified={emailVerified}
        onContinueToLogin={() => {
          setScreen('login');
          setLoginName(email);
          setLoginPassword('');
          setError('');
        }}
        message={error}
      />
    );
  }

  if (screen === 'login') {
    return (
      <LoginScreen
        english={english}
        onToggleLanguage={toggleLanguage}
        loginName={loginName}
        onLoginName={setLoginName}
        password={loginPassword}
        onPassword={setLoginPassword}
        isLoading={isLoggingIn}
        message={error}
        onLogin={handleLogin}
        onGoToRegister={() => {
          setScreen('register');
          setError('');
        }}
      />
    );
  }

  return (
    <HomeScreen
      english={english}
      onToggleLanguage={toggleLanguage}
      token={sessionToken ?? ''}
      onLogout={handleLogout}
    />
  );
};

export default App;
