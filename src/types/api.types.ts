export interface AuthRequest {
  license_code: string;
  company_id: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    session_info: {
      bearer_token: string;
      endpoint_id: string;
      expires_at: string; // ISO date string
    };
    license_info: {
      company_name: string;
      company_logo_url?: string;
      code: string;
      expires_at: string; // ISO date string
    };
    endpoint_info: {
      "function-list": string;
      "function-execute": string;
      "addin-configuration": string;
    };
  };
}

export interface RefreshTokenRequest {
  company_id: string;
  endpoint_id: string;
}

export interface RefreshTokenResponse {
  success: boolean;
  message: string;
  data: {
    access_token: string;
    expires_in: number;
  };
}

export interface FunctionListRequest {
  company_id: string;
  endpoint_id: string;
  format?: string;
}

export interface FunctionParameter {
  name: string;
  type: string;
  description?: string;
  optional?: boolean;
  default?: any;
}

export interface FunctionMetadata {
  id?: number;
  name: string;
  version?: string;
  description?: string;
  parameters: FunctionParameter[];
  result?: {
    type: string;
  };
  status?: string;
  category?: string;
  options?: {
    sync?: boolean;
    cancelable?: boolean;
  };
}

export interface FunctionListResponse {
  success: boolean;
  message: string;
  data: {
    functions: FunctionMetadata[];
  };
}

export interface FunctionExecuteRequest {
  company_id: string;
  endpoint_id: string;
  function_id: number;
  data: {
    parameters: Record<string, any>;
  };
  timestamp: string;
}

export interface FunctionExecuteResponse {
  success: boolean;
  message: string;
  data: {
    result: any;
    execution_time_ms?: number;
  };
  error?: {
    code: string;
    message: string;
  };
}

export interface BulkFunctionExecuteRequest {
  company_id: string;
  endpoint_id: string;
  executions: Array<{
    function_id: number;
    data: {
      parameters: Record<string, any>;
    };
    cell_address?: string;
  }>;
  timestamp: string;
}

export interface BulkFunctionExecuteResponse {
  success: boolean;
  message: string;
  data: {
    results: Array<{
      cell_address?: string;
      result: any;
      success: boolean;
      error?: string;
    }>;
  };
}

export interface AddinConfigurationRequest {
  company_id: string;
  endpoint_id: string;
}

export interface AddinConfigurationResponse {
  success: boolean;
  message: string;
  data: {
    token_expiry_minutes: number;
    request_timeout_ms: number;
    rate_limit_per_minute: number;
    max_bulk_executions: number;
  };
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: {
    code: string;
    details?: any;
  };
}
