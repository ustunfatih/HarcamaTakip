import authStorage from './authStorage';

const BASE_URL = 'https://api.ynab.com/v1';

export type TokenValidationErrorType = 'auth' | 'rate_limit' | 'network' | 'unknown';

export interface TokenValidationResult {
  isValid: boolean;
  error?: {
    type: TokenValidationErrorType;
    message: string;
  };
}

export type TokenProvider = () => Promise<string | null> | string | null;

interface YNABClientOptions {
  tokenProvider: TokenProvider;
  onAuthFailure?: () => void | Promise<void>;
  /** Optional hook to log sanitized diagnostics. */
  telemetry?: (message: string, metadata?: Record<string, unknown>) => void;
  /** When true, validation failures will skip prompting. Useful for background checks. */
  silentAuthFailure?: boolean;
}

const redactSensitive = (payload: unknown): unknown => {
  if (payload == null) return payload;

  if (typeof payload === 'string') {
    return payload
      .replace(/Bearer\s+[^\s]+/gi, 'Bearer [REDACTED]')
      .replace(/token=[^&\s]+/gi, 'token=[REDACTED]');
  }

  if (Array.isArray(payload)) {
    return payload.map((item) => redactSensitive(item));
  }

  if (payload instanceof Headers) {
    return Array.from(payload.entries()).reduce<Record<string, unknown>>((acc, [key, value]) => {
      acc[key] = redactSensitive(value);
      return acc;
    }, {});
  }

  if (typeof payload === 'object') {
    return Object.entries(payload).reduce<Record<string, unknown>>((acc, [key, value]) => {
      if (/token|authorization|auth/gi.test(key)) {
        acc[key] = '[REDACTED]';
        return acc;
      }
      acc[key] = redactSensitive(value);
      return acc;
    }, {});
  }

  return payload;
};

export const REAUTH_EVENT = 'ynab:reauth-required';

const promptReauthentication = () => {
  if (typeof window === 'undefined') return;

  try {
    // Dispatch an event so the UI can show a dedicated prompt/modal.
    window.dispatchEvent(new CustomEvent(REAUTH_EVENT));
  } catch (error) {
    // Fallback to a simple alert if custom events are blocked.
    if (typeof window.alert === 'function') {
      window.alert('Oturumunuzun süresi doldu. Lütfen yeniden giriş yapın.');
    }
  }
};

export class YNABClient {
  private tokenProvider: TokenProvider;
  private onAuthFailure?: () => void | Promise<void>;
  private telemetry?: (message: string, metadata?: Record<string, unknown>) => void;
  private silentAuthFailure: boolean;

  constructor(options: YNABClientOptions) {
    this.tokenProvider = options.tokenProvider;
    this.onAuthFailure = options.onAuthFailure;
    this.telemetry = options.telemetry;
    this.silentAuthFailure = Boolean(options.silentAuthFailure);
  }

  private async resolveToken(): Promise<string | null> {
    try {
      const token = await this.tokenProvider();
      const sanitized = token?.trim();
      return sanitized || null;
    } catch (error) {
      this.log('Token provider failed to resolve token', { error });
      return null;
    }
  }

  private async buildHeaders(initHeaders?: HeadersInit): Promise<HeadersInit> {
    const headers = new Headers(initHeaders || {});
    const token = await this.resolveToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    headers.set('Content-Type', headers.get('Content-Type') || 'application/json');
    return headers;
  }

  private log(message: string, metadata?: Record<string, unknown>) {
    if (!this.telemetry) return;
    try {
      this.telemetry(message, metadata ? redactSensitive(metadata) as Record<string, unknown> : undefined);
    } catch (error) {
      console.warn('YNAB telemetry handler failed', error);
    }
  }

  private async handleAuthFailure(response: Response) {
    this.log('YNAB auth failure detected', {
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
    });

    if (this.onAuthFailure) {
      await this.onAuthFailure();
    }

    if (!this.silentAuthFailure) {
      promptReauthentication();
    }
  }

  async request(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = await this.buildHeaders(init.headers);
    const requestInit: RequestInit = {
      ...init,
      headers,
    };

    const url = path.startsWith('http') ? path : `${BASE_URL}${path}`;

    try {
      const response = await fetch(url, requestInit);

      if (response.status === 401 || response.status === 403) {
        await this.handleAuthFailure(response);
      }

      if (!response.ok) {
        this.log('YNAB request completed with non-OK status', {
          url,
          method: requestInit.method || 'GET',
          status: response.status,
        });
      }

      return response;
    } catch (error) {
      this.log('YNAB request failed', {
        url,
        method: requestInit.method || 'GET',
        error,
      });
      throw error;
    }
  }
}

const defaultTelemetry = (message: string, metadata?: Record<string, unknown>) => {
  const safeMetadata = metadata ? redactSensitive(metadata) as Record<string, unknown> : undefined;
  console.warn(`[YNABClient] ${message}`, safeMetadata);
};

export const defaultYNABClient = new YNABClient({
  tokenProvider: () => authStorage.getToken(),
  onAuthFailure: async () => {
    await authStorage.clearToken();
  },
  telemetry: defaultTelemetry,
});

/**
 * Validate a YNAB personal access token against a lightweight endpoint.
 */
export async function validateToken(token: string): Promise<TokenValidationResult> {
  const client = new YNABClient({
    tokenProvider: () => token,
    // Avoid prompting during validation; callers can handle UI flow.
    silentAuthFailure: true,
  });

  const sanitizedToken = token.trim();

  if (!sanitizedToken) {
    return {
      isValid: false,
      error: {
        type: 'unknown',
        message: 'Token boş olamaz.',
      },
    };
  }

  try {
    const response = await client.request('/user', {
      headers: {
        // Content-Type is handled by the client; keep headers minimal here.
      },
    });

    if (response.status === 401 || response.status === 403) {
      return {
        isValid: false,
        error: {
          type: 'auth',
          message: 'Token doğrulanamadı veya süresi dolmuş.',
        },
      };
    }

    if (response.status === 429) {
      return {
        isValid: false,
        error: {
          type: 'rate_limit',
          message: 'Çok fazla istek gönderildi. Lütfen biraz sonra tekrar deneyin.',
        },
      };
    }

    if (!response.ok) {
      return {
        isValid: false,
        error: {
          type: 'unknown',
          message: `YNAB doğrulama hatası: ${response.statusText || response.status}`,
        },
      };
    }

    // A successful response indicates the token is valid.
    return { isValid: true };
  } catch (error) {
    return {
      isValid: false,
      error: {
        type: 'network',
        message: 'Ağ bağlantısı kurulamadı. Lütfen internetinizi kontrol edin.',
      },
    };
  }
}
