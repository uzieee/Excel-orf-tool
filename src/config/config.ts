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

const getEnv = (key: keyof ImportMetaEnv, fallback: string): string => {
  try {
    return (import.meta.env && import.meta.env[key]) || fallback;
  } catch (e) {
    return fallback;
  }
};

const config: AppConfig = {

  apiRootUrl: getEnv(
    "VITE_API_ROOT_URL",
    "https://zpdwekrejwwncdikouve.supabase.co/functions/v1"
  ),

  endpoints: {
    authEndpoint: getEnv("VITE_AUTH_ENDPOINT", "/auth-endpoint"),
    refreshToken: getEnv("VITE_REFRESH_TOKEN_ENDPOINT", "/refresh-token"),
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

  tokenRefreshMinutesBeforeExpiry: parseInt(
    getEnv("VITE_TOKEN_REFRESH_MINUTES_BEFORE_EXIRY", "5")
  ),
  defaultTokenExpiryMinutes: parseInt(
    getEnv("VITE_DEFAULT_TOKEN_EXPIRY_MINUTES", "86400")
  ),
  requestTimeoutMs: parseInt(getEnv("VITE_REQUEST_TIMEOUT_MS", "30000")),

  defaultLanguage: getEnv("VITE_DEFAULT_LANGUAGE", "en"),
  supportedLanguages: getEnv("VITE_SUPPORTED_LANGUAGES", "en,nl,de,fr").split(
    ","
  ),

  encryption: {
    algorithm: getEnv("VITE_ENCRYPTION_ALGORITHM", "AES-GCM"),
    keyDerivationIterations: parseInt(
      getEnv("VITE_ENCRYPTION_KEY_DERIVATION_ITERATIONS", "100000")
    ),
  },

  ui: {
    functionListPageSize: parseInt(
      getEnv("VITE_FUNCTION_LIST_PAGE_SIZE", "50")
    ),
    maxFunctionListVirtualized: parseInt(
      getEnv("VITE_MAX_FUNCTION_LIST_VIRTUALIZED", "1000")
    ),
  },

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
