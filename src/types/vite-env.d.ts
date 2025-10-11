interface ImportMetaEnv {
  readonly VITE_API_ROOT_URL: string;
  readonly VITE_SERVER_URL: string;
  readonly VITE_AUTH_ENDPOINT: string;
  readonly VITE_REFRESH_TOKEN_ENDPOINT: string;
  readonly VITE_FUNCTION_LIST_ENDPOINT: string;
  readonly VITE_FUNCTION_EXECUTE_ENDPOINT: string;
  readonly VITE_ADDIN_CONFIG_ENDPOINT: string;
  readonly VITE_HEALTH_CHECK_ENDPOINT: string;
  readonly VITE_TOKEN_REFRESH_MINUTES_BEFORE_EXIRY: string;
  readonly VITE_DEFAULT_TOKEN_EXPIRY_MINUTES: string;
  readonly VITE_REQUEST_TIMEOUT_MS: string;
  readonly VITE_DEFAULT_LANGUAGE: string;
  readonly VITE_SUPPORTED_LANGUAGES: string;
  readonly VITE_ENCRYPTION_ALGORITHM: string;
  readonly VITE_ENCRYPTION_KEY_DERIVATION_ITERATIONS: string;
  readonly VITE_FUNCTION_LIST_PAGE_SIZE: string;
  readonly VITE_MAX_FUNCTION_LIST_VIRTUALIZED: string;
  readonly VITE_LOGGING_ENABLED: string;
  readonly VITE_LOGGING_LEVEL: string;
  readonly VITE_DEV_MODE: string;
  readonly VITE_DEBUG_MODE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

