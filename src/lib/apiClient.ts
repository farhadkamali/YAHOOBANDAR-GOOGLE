import type { ApiResult, JsonObject } from '../types';

const BASE_URL = '/api/';

const ALLOWED_EXACT_MIMES = new Set([
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function isRecord(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function extractTokenFromBody(body: JsonObject): string {
  const candidates: unknown[] = [
    body.token,
    body.access_token,
    isRecord(body.data) ? body.data.token : undefined,
    isRecord(body.data) ? body.data.access_token : undefined,
    isRecord(body.session) ? body.session.token : undefined,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return '';
}

export function asRecordArray(value: unknown): JsonObject[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord);
}

export function pickFirstArray(body: JsonObject, keys: string[]): JsonObject[] {
  for (const key of keys) {
    const candidate = body[key];
    if (Array.isArray(candidate)) {
      return asRecordArray(candidate);
    }
  }
  return [];
}

export function asString(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return fallback;
}

export function asNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function asBoolean(val: unknown, fallback = false): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1;
  if (typeof val === 'string') {
    const lower = val.trim().toLowerCase();
    if (lower === '1' || lower === 'true' || lower === 'public') return true;
    if (lower === '0' || lower === 'false' || lower === 'private') return false;
  }
  return fallback;
}

async function request(
  path: string,
  method: 'GET' | 'POST',
  payload?: JsonObject | null,
  token?: string | null
): Promise<ApiResult> {
  if (!path || path.startsWith('/') || path.includes('..')) {
    throw new Error('Invalid API path');
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (token && token.trim().length > 0) {
    headers['Authorization'] = `Bearer ${token.trim()}`;
  }
  if (method === 'POST') {
    headers['Content-Type'] = 'application/json; charset=utf-8';
  }

  let response: Response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: method === 'POST' ? JSON.stringify(payload ?? {}) : undefined,
    });
  } catch {
    throw new Error('Could not connect to the server. Check your internet connection.');
  }

  const raw = await response.text();
  let json: JsonObject = {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isRecord(parsed)) {
      json = parsed;
    }
  } catch {
    json = {};
  }

  const success = response.ok && json.success === true;
  const fallbackMsg = response.ok
    ? 'Unexpected server response'
    : `Server error (${response.status})`;
  const message =
    typeof json.message === 'string' && json.message.length > 0
      ? json.message
      : fallbackMsg;

  return {
    httpCode: response.status,
    success,
    message,
    body: json,
  };
}

export const ApiClient = {
  register(
    username: string,
    email: string,
    password: string,
    confirmPassword: string
  ): Promise<ApiResult> {
    return request('register.php', 'POST', {
      username,
      email,
      password,
      confirm_password: confirmPassword,
    });
  },

  verifyEmail(email: string, code: string): Promise<ApiResult> {
    return request('verify_email.php', 'POST', { email, code });
  },

  login(login: string, password: string, deviceName?: string): Promise<ApiResult> {
    const payload: JsonObject = { login, password };
    if (deviceName && deviceName.trim()) {
      payload.device_name = deviceName.trim();
    }
    return request('login.php', 'POST', payload);
  },

  logout(token: string): Promise<ApiResult> {
    return request('logout.php', 'POST', {}, token);
  },

  get(path: string, token?: string | null): Promise<ApiResult> {
    return request(path, 'GET', null, token);
  },

  post(path: string, payload: JsonObject, token?: string | null): Promise<ApiResult> {
    return request(path, 'POST', payload, token);
  },

  async uploadMedia(
    file: File,
    conversationId: number,
    token: string
  ): Promise<ApiResult> {
    if (conversationId <= 0) throw new Error('Invalid conversation');
    if (!token || !token.trim()) throw new Error('Login required');

    const mime = file.type || 'application/octet-stream';
    const allowed =
      mime.startsWith('image/') ||
      mime.startsWith('audio/') ||
      ALLOWED_EXACT_MIMES.has(mime);
    if (!allowed) {
      throw new Error('This file type is not supported');
    }
    if (file.size < 1 || file.size > 10 * 1024 * 1024) {
      throw new Error('File must be 10 MB or smaller');
    }

    const formData = new FormData();
    formData.append('conversation_id', String(conversationId));
    formData.append('file', file, file.name.slice(0, 120) || 'attachment');

    let response: Response;
    try {
      response = await fetch(BASE_URL + 'upload_media.php', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token.trim()}`,
        },
        body: formData,
      });
    } catch {
      throw new Error('Could not connect to the server. Check your internet connection.');
    }

    const raw = await response.text();
    let json: JsonObject = {};
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isRecord(parsed)) json = parsed;
    } catch {
      json = {};
    }

    const success = response.ok && json.success === true;
    const message =
      typeof json.message === 'string' && json.message.length > 0
        ? json.message
        : response.ok
          ? 'Unexpected server response'
          : `Server error (${response.status})`;

    return {
      httpCode: response.status,
      success,
      message,
      body: json,
    };
  },
};
