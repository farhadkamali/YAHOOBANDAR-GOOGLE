import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface ProfileAvatarProps {
  photoUri: string | null;
  sizePx?: number;
  onClick?: () => void;
  ariaLabel?: string;
}

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  photoUri,
  sizePx = 44,
  onClick,
  ariaLabel = 'Profile photo',
}) => {
  const [imgError, setImgError] = useState(false);

  const fontSize = Math.round(sizePx * 0.3);

  const content =
    photoUri && !imgError ? (
      <img
        src={photoUri}
        alt={ariaLabel}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="h-full w-full object-cover"
      />
    ) : (
      <span
        className="font-black text-[#087F8C] select-none"
        style={{ fontSize: `${fontSize}px` }}
      >
        YB
      </span>
    );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#DDF2F2] shadow-md transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {content}
      </button>
    );
  }

  return (
    <div
      style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#DDF2F2] shadow-md"
    >
      {content}
    </div>
  );
};

interface ProfileScreenProps {
  english: boolean;
  displayName: string;
  onDisplayNameChange: (name: string) => void;
  photoUri: string | null;
  onPhotoSelected: (dataUrl: string) => void;
  onSave: () => void;
  onBack: () => void;
  onLogout: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  english,
  displayName,
  onDisplayNameChange,
  photoUri,
  onPhotoSelected,
  onSave,
  onBack,
  onLogout,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleChoosePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onPhotoSelected(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  return (
    <div className="flex min-h-full flex-col bg-[#F7F5FB]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleChoosePhoto}
      />

      <div
        className="w-full px-5 py-4 text-white"
        style={{
          background: 'linear-gradient(135deg, #30204F 0%, #7254B8 100%)',
        }}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
          >
            {english ? (
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{english ? 'Back' : 'بازگشت'}</span>
          </button>
          <span className="text-xs font-bold tracking-wide text-[#E7DFF5]">
            {english ? 'MY ACCOUNT' : 'حساب کاربری'}
          </span>
        </div>

        <div className="mx-auto flex max-w-3xl flex-col items-center pb-4 pt-4 text-center">
          <ProfileAvatar
            photoUri={photoUri}
            sizePx={112}
            onClick={() => fileInputRef.current?.click()}
            ariaLabel={english ? 'Change profile photo' : 'تغییر عکس پروفایل'}
          />
          <h2 className="mt-3 text-[21px] font-extrabold text-white">
            {displayName.trim()
              ? displayName
              : english
                ? 'Your display name'
                : 'نام نمایشی شما'}
          </h2>
          <p className="mt-1 text-xs text-[#E6DDF7]">
            {english ? 'Yahoo bandar member' : 'عضو Yahoo bandar'}
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-1 min-h-[40px] px-3 py-1.5 text-sm font-bold text-white hover:underline"
          >
            {english ? 'Change profile photo' : 'تغییر عکس پروفایل'}
          </button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl p-4 sm:p-6">
        <h3 className="mb-2.5 text-lg font-bold text-[#241B35]">
          {english ? 'Personal information' : 'اطلاعات شخصی'}
        </h3>

        <form
          onSubmit={handleSave}
          className="rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(36,27,53,0.05)]"
        >
          <label
            htmlFor="profile-display-name"
            className="mb-1.5 block text-xs font-medium text-[#4A3E63]"
          >
            {english ? 'Display name' : 'نام نمایشی'}
          </label>
          <input
            id="profile-display-name"
            type="text"
            value={displayName}
            onChange={(e) => onDisplayNameChange(e.target.value)}
            placeholder={english ? 'Display name' : 'نام نمایشی'}
            className="min-h-[48px] w-full rounded-[15px] border border-[#D4CCE2] bg-white px-3.5 py-2.5 text-sm text-[#190044] focus:border-[#6650A4] focus:outline-none"
          />

          <button
            type="submit"
            className="mt-3 min-h-[48px] w-full rounded-[15px] bg-[#6650A4] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#543E91]"
          >
            {english ? 'Save changes' : 'ذخیره تغییرات'}
          </button>

          {savedFeedback && (
            <p className="mt-2 text-center text-xs font-medium text-[#16803C]">
              {english ? 'Saved locally' : 'تغییرات روی این دستگاه ذخیره شد'}
            </p>
          )}
        </form>

        <p className="mt-3 text-xs leading-relaxed text-[#898397]">
          {english
            ? 'Your profile photo and display name are currently stored on this device. Server sync needs a profile API.'
            : 'عکس و نام نمایشی فعلاً روی همین دستگاه ذخیره می‌شوند؛ همگام‌سازی بین دستگاه‌ها به API پروفایل روی هاست نیاز دارد.'}
        </p>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] w-full rounded-xl px-4 py-2.5 text-sm font-bold text-[#B3261E] transition-colors hover:bg-[#B3261E]/10"
          >
            {english ? 'Sign out of account' : 'خروج از حساب کاربری'}
          </button>
        </div>
      </div>
    </div>
  );
};
