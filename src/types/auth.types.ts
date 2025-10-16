/**
 * Application Type Definitions
 * Core types for the ORF Tool Excel Add-in
 */

// ========== AUTHENTICATION TYPES ==========

export interface AuthToken {
  bearerToken: string;
  refreshToken: string;
  endpointId: string;
  companyId: string;
  companyName: string;
  companyLogo: string | null;
  createdAt: Date;
  expiresAt: Date;
}

export interface LicenseCredentials {
  licenseKey: string;
  companyId: string;
}

export interface AddinConfig {
  tokenExpiryMinutes: number;
  requestTimeoutMs: number;
  rateLimitPerMinute: number;
  maxBulkExecutions: number;
}

// ========== LICENSE INFO DISPLAY ==========
// Requirements AC1.4: License info to display on License Management tab

export interface LicenseInfo {
  companyName: string;
  companyLogo: string | null;
  licenseKey: string; // Will be masked in UI
  isActive: boolean;
}

// ========== STORAGE TYPES ==========

export interface EncryptedData {
  iv: string; // Initialization vector (base64)
  data: string; // Encrypted data (base64)
  salt: string; // Salt for key derivation (base64)
}

// ========== UI STATE TYPES ==========

export interface AppState {
  isAuthenticated: boolean;
  isLoading: boolean;
  selectedTab: "dashboard" | "license";
  error: string | null;
}

export interface DashboardState {
  functionsLoaded: boolean;
  functionCount: number;
  lastSyncTime: Date | null;
}

// ========== FUNCTION EXECUTION TYPES ==========

export interface FunctionExecution {
  functionName: string;
  parameters: Record<string, any>;
  cellAddress?: string;
}

export interface FunctionExecutionResult {
  cellAddress?: string;
  result: any;
  success: boolean;
  error?: string;
  executionTime?: number;
}

// ========== ERROR TYPES ==========

export interface AppError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

export enum ErrorCode {
  AUTH_FAILED = "AUTH_FAILED",
  TOKEN_EXPIRED = "TOKEN_EXPIRED",
  NETWORK_ERROR = "NETWORK_ERROR",
  FUNCTION_NOT_FOUND = "FUNCTION_NOT_FOUND",
  INVALID_PARAMETERS = "INVALID_PARAMETERS",
  API_ERROR = "API_ERROR",
  UNKNOWN_ERROR = "UNKNOWN_ERROR",
}

// ========== LANGUAGE TYPES ==========

export type SupportedLanguage = "en" | "nl" | "de" | "fr";

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
}

/**
 * API Type Definitions
 * Types for all API requests and responses
 */

// ========== BASE RESPONSE TYPE ==========

export interface BaseApiResponse {
  success: boolean;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error_code?: string;
  details?: any;
}

// ========== AUTHENTICATION ==========

export interface AuthRequest {
  license_code: string;
  company_id: string;
}

export interface AuthResponse extends BaseApiResponse {
  data: {
    session_info: {
      bearer_token: string;
      endpoint_id: string;
      expires_at: string; // ISO date string
    };
    license_info: {
      company_name: string;
      company_logo_url: string | null;
      license_status: string;
    };
  };
}

// ========== TOKEN REFRESH ==========

export interface RefreshTokenRequest {
  company_id: string;
  endpoint_id: string;
}

export interface RefreshTokenResponse extends BaseApiResponse {
  data: {
    access_token: string;
    expires_in: number; // seconds
    token_type: string;
  };
}

// ========== FUNCTION LIST ==========

export interface FunctionListRequest {
  company_id: string;
  endpoint_id: string;
  format?: string; // e.g., "excel-manifest"
}

export interface FunctionParameter {
  name: string;
  type: string;
  description?: string;
  optional?: boolean;
  default?: any;
}

export interface FunctionMetadata {
  id: number;
  name: string;
  description?: string;
  parameters: FunctionParameter[];
  result?: {
    type: string;
    description?: string;
  };
  options?: {
    volatile?: boolean;
    stream?: boolean;
    requiresAddress?: boolean;
  };
  status?: string;
  version?: string;
}

export interface FunctionListResponse extends BaseApiResponse {
  data: {
    functions: FunctionMetadata[];
    namespace?: string;
    total_count: number;
  };
}

// ========== FUNCTION EXECUTION ==========

export interface FunctionExecuteRequest {
  company_id: string;
  endpoint_id: string;
  function_id?: number;
  function_name?: string;
  data: {
    parameters: Record<string, any>;
  };
  timestamp: string;
  cell_address?: string;
}

export interface FunctionExecuteResponse extends BaseApiResponse {
  data: {
    result?: any;
    output?: any;
    execution_time_ms?: number;
    metadata?: Record<string, any>;
  };
}

// ========== BULK EXECUTION ==========

export interface BulkFunctionExecuteRequest {
  company_id: string;
  endpoint_id: string;
  executions: Array<{
    function_id?: number;
    function_name?: string;
    data: {
      parameters: Record<string, any>;
    };
    cell_address?: string;
  }>;
  timestamp: string;
}

export interface BulkFunctionExecuteResponse extends BaseApiResponse {
  data: {
    results: Array<{
      cell_address?: string;
      result: any;
      success: boolean;
      error?: string;
      execution_time_ms?: number;
    }>;
    total_executions: number;
    successful: number;
    failed: number;
  };
}

// ========== ADD-IN CONFIGURATION ==========

export interface AddinConfigurationRequest {
  company_id: string;
  endpoint_id: string;
}

export interface AddinConfigurationResponse extends BaseApiResponse {
  data: {
    token_expiry_minutes: number;
    request_timeout_ms: number;
    rate_limit_per_minute: number;
    max_bulk_executions: number;
    features?: {
      bulk_execution_enabled: boolean;
      streaming_enabled: boolean;
      caching_enabled: boolean;
    };
  };
}

// ========== HEALTH CHECK ==========

export interface HealthCheckResponse extends BaseApiResponse {
  data?: {
    status: string;
    timestamp: string;
    version?: string;
  };
}
