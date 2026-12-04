import React from 'react';

interface LanguageButtonProps {
  english: boolean;
  onToggle: () => void;
}

export const LanguageButton: React.FC<LanguageButtonProps> = ({ english, onToggle }) => {
  return (
    <div className="flex w-full justify-end">
      <button
        type="button"
        onClick={onToggle}
        className="min-h-[40px] rounded-xl px-3 py-1.5 text-sm font-bold text-[#7200D8] transition-colors hover:bg-[#7200D8]/10 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7200D8]"
      >
        {english ? 'فارسی' : 'English'}
      </button>
    </div>
  );
};

interface AuthBrandHeaderProps {
  english: boolean;
}

export const AuthBrandHeader: React.FC<AuthBrandHeaderProps> = ({ english }) => {
  return (
    <div className="mb-3.5 flex w-full flex-col items-center text-center">
      <div
        className="flex h-[92px] w-[92px] items-center justify-center rounded-full shadow-[0_10px_24px_rgba(61,0,168,0.28)]"
        style={{
          background: 'linear-gradient(135deg, #8D2BFF 0%, #3D00A8 100%)',
        }}
        aria-hidden="true"
      >
        <span className="text-[42px] font-black leading-none tracking-tight text-white">
          Y!
        </span>
      </div>
      <h1 className="mt-2.5 text-[30px] font-extrabold tracking-tight text-[#190044]">
        Yahoo bandar
      </h1>
      <p className="mt-0.5 text-[13px] font-medium text-[#806A9D]">
        {english ? 'Chat • Connect • Smile  😊' : 'گفتگو کن • وصل شو • لبخند بزن  😊'}
      </p>
    </div>
  );
};
