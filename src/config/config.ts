export interface AppConfig {
  apiRootUrl: string;
  endpoints: {
    authEndpoint: string;
    refreshToken: string;
    functionList: string;
    functionExecute: string;
    addinConfiguration: string;
    healthCheck: string;
  };
  tokenRefreshMinutesBeforeExpiry: number;
  defaultTokenExpiryMinutes: number;
  requestTimeoutMs: number;
  defaultLanguage: string;
  supportedLanguages: string[];
  encryption: {
    algorithm: string;
    keyDerivationIterations: number;
  };
  ui: {
    functionListPageSize: number;
    maxFunctionListVirtualized: number;
  };
  logging: {
    enabled: boolean;
    level: "debug" | "info" | "warn" | "error";
  };
}

// FIXED: TypeScript error - use index signature for dynamic access
const getEnv = (key: string, fallback: string): string => {
  try {
    const env = import.meta.env as unknown as Record<
      string,
      string | undefined
    >;
    return env[key] || fallback;
  } catch (e) {
    return fallback;
  }
};

const config: AppConfig = {
  // API Configuration (Requirements: centralized config)
  apiRootUrl: getEnv(
    "VITE_API_ROOT_URL",
    "https://zpdwekrejwwncdikouve.supabase.co/functions/v1"
  ),

  endpoints: {
    // NOTE: These are fallback values. The actual endpoints are provided dynamically
    // by the auth-endpoint response in the endpoint_info field
    authEndpoint: getEnv("VITE_AUTH_ENDPOINT", "/auth-endpoint"),
    refreshToken: getEnv("VITE_REFRESH_TOKEN_ENDPOINT", "/refresh-token"),
    // Updated to match API response format: /api-gateway/api/v1/ (with slash)
    functionList: getEnv(
      "VITE_FUNCTION_LIST_ENDPOINT",
      "/api-gateway/api/v1/function-list"
    ),
    functionExecute: getEnv(
      "VITE_FUNCTION_EXECUTE_ENDPOINT",
      "/api-gateway/api/v1/function-execute"
    ),
    addinConfiguration: getEnv(
      "VITE_ADDIN_CONFIG_ENDPOINT",
      "/api-gateway/api/v1/addin-configuration"
    ),
    healthCheck: getEnv("VITE_HEALTH_CHECK_ENDPOINT", "/health-check"),
  },

  // Token Management (Requirements AC1.3)
  tokenRefreshMinutesBeforeExpiry: parseInt(
    getEnv("VITE_TOKEN_REFRESH_MINUTES_BEFORE_EXPIRY", "5"),
    10
  ),
  // FIXED: Default should be in minutes, not 86400 (that's seconds for 24 hours = 1440 minutes)
  defaultTokenExpiryMinutes: parseInt(
    getEnv("VITE_DEFAULT_TOKEN_EXPIRY_MINUTES", "1440"),
    10
  ),
  requestTimeoutMs: parseInt(getEnv("VITE_REQUEST_TIMEOUT_MS", "30000"), 10),

  // Localization (Requirements: multi-language support)
  defaultLanguage: getEnv("VITE_DEFAULT_LANGUAGE", "en"),
  supportedLanguages: getEnv("VITE_SUPPORTED_LANGUAGES", "en,nl,de,fr").split(
    ","
  ),

  // Encryption (Requirements AC4.2: Web Crypto API AES-GCM)
  encryption: {
    algorithm: getEnv("VITE_ENCRYPTION_ALGORITHM", "AES-GCM"),
    keyDerivationIterations: parseInt(
      getEnv("VITE_ENCRYPTION_KEY_DERIVATION_ITERATIONS", "100000"),
      10
    ),
  },

  // UI Configuration (Requirements AC5.4: handle large function lists)
  ui: {
    functionListPageSize: parseInt(
      getEnv("VITE_FUNCTION_LIST_PAGE_SIZE", "50"),
      10
    ),
    maxFunctionListVirtualized: parseInt(
      getEnv("VITE_MAX_FUNCTION_LIST_VIRTUALIZED", "1000"),
      10
    ),
  },

  // Logging (Requirements: consistent logging)
  logging: {
    enabled: getEnv("VITE_LOGGING_ENABLED", "true") === "true",
    level: getEnv("VITE_LOGGING_LEVEL", "info") as
      | "debug"
      | "info"
      | "warn"
      | "error",
  },
};

export default config;
