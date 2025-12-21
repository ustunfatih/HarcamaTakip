const BASE_URL = 'https://api.ynab.com/v1';

export type TokenValidationErrorType = 'auth' | 'rate_limit' | 'network' | 'unknown';

export interface TokenValidationResult {
  isValid: boolean;
  error?: {
    type: TokenValidationErrorType;
    message: string;
  };
}

/**
 * Validate a YNAB personal access token against a lightweight endpoint.
 */
export async function validateToken(token: string): Promise<TokenValidationResult> {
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
    const response = await fetch(`${BASE_URL}/user`, {
      headers: {
        Authorization: `Bearer ${sanitizedToken}`,
      },
    });

    if (response.status === 401) {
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
