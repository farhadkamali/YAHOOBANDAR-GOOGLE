const TOKEN_KEY = 'yahoo_bandar_session_token';
const PROFILE_NAME_KEY = 'yahoo_bandar_profile_display_name';
const PROFILE_PHOTO_KEY = 'yahoo_bandar_profile_photo';
const LANG_KEY = 'yahoo_bandar_english';

export const SessionStore = {
  save(token: string): void {
    const trimmed = token.trim();
    if (!trimmed) {
      throw new Error('Invalid session token');
    }
    localStorage.setItem(TOKEN_KEY, trimmed);
  },

  read(): string | null {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token || !token.trim()) return null;
      return token.trim();
    } catch {
      return null;
    }
  },

  clear(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage failures
    }
  },
};

export const ProfileStore = {
  getDisplayName(): string {
    try {
      return localStorage.getItem(PROFILE_NAME_KEY) ?? '';
    } catch {
      return '';
    }
  },

  saveDisplayName(name: string): void {
    try {
      localStorage.setItem(PROFILE_NAME_KEY, name.trim());
    } catch {
      // Ignore storage failures
    }
  },

  getPhotoUri(): string | null {
    try {
      return localStorage.getItem(PROFILE_PHOTO_KEY);
    } catch {
      return null;
    }
  },

  savePhotoUri(dataUrl: string): void {
    try {
      localStorage.setItem(PROFILE_PHOTO_KEY, dataUrl);
    } catch {
      // Ignore storage failures
    }
  },

  getEnglishPreference(): boolean {
    try {
      return localStorage.getItem(LANG_KEY) === 'true';
    } catch {
      return false;
    }
  },

  saveEnglishPreference(english: boolean): void {
    try {
      localStorage.setItem(LANG_KEY, english ? 'true' : 'false');
    } catch {
      // Ignore storage failures
    }
  },
};
