import config from "@/config/config";
import logger from "@/utils/logger";
import type {
  AuthRequest,
  AuthResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
  FunctionListRequest,
  FunctionListResponse,
  FunctionExecuteRequest,
  FunctionExecuteResponse,
  BulkFunctionExecuteRequest,
  BulkFunctionExecuteResponse,
  AddinConfigurationRequest,
  AddinConfigurationResponse,
  ApiErrorResponse,
} from "@/types/api.types";

class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.apiRootUrl;
  }

  private async fetch<T>(
    endpoint: string,
    options: RequestInit = {},
    requiresAuth = false,
    bearerToken?: string
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      config.requestTimeoutMs
    );

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string>),
      };

      if (requiresAuth && bearerToken) {
        headers["Authorization"] = `Bearer ${bearerToken}`;
      }

      logger.debug(`API Request: ${options.method || "GET"} ${url}`);

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (!response.ok) {
        logger.warn(`API Error: ${response.status}`, data);
        throw new Error(data.message || `HTTP ${response.status}`);
      }

      logger.debug(`API Response: ${options.method || "GET"} ${url}`, {
        success: data.success,
      });

      return data as T;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error) {
        if (error.name === "AbortError") {
          logger.error("API request timeout");
          throw new Error("Request timeout. Please check your connection.");
        }
        logger.error("API request failed", error);
        throw error;
      }

      throw new Error("Unknown error occurred");
    }
  }

  async authenticate(
    licenseCode: string,
    companyId: string
  ): Promise<AuthResponse> {
    const request: AuthRequest = {
      license_code: licenseCode,
      company_id: companyId,
    };

    return this.fetch<AuthResponse>(config.endpoints.authEndpoint, {
      method: "POST",
      body: JSON.stringify(request),
    });
  }

  async refreshToken(
    companyId: string,
    endpointId: string
  ): Promise<RefreshTokenResponse> {
    const request: RefreshTokenRequest = {
      company_id: companyId,
      endpoint_id: endpointId,
    };

    return this.fetch<RefreshTokenResponse>(config.endpoints.refreshToken, {
      method: "POST",
      body: JSON.stringify(request),
    });
  }

  async getFunctionList(
    companyId: string,
    endpointId: string,
    bearerToken: string,
    functionListEndpoint?: string,
    format = "excel-manifest"
  ): Promise<FunctionListResponse> {
    const request: FunctionListRequest = {
      company_id: companyId,
      endpoint_id: endpointId,
      format,
    };

    // Use dynamic endpoint from auth response, fallback to config
    const endpoint = functionListEndpoint || config.endpoints.functionList;

    return this.fetch<FunctionListResponse>(
      endpoint,
      {
        method: "POST",
        body: JSON.stringify(request),
      },
      true,
      bearerToken
    );
  }

  async executeFunction(
    companyId: string,
    endpointId: string,
    bearerToken: string,
    functionId: number,
    parameters: Record<string, any>,
    functionExecuteEndpoint?: string
  ): Promise<FunctionExecuteResponse> {
    const request: FunctionExecuteRequest = {
      company_id: companyId,
      endpoint_id: endpointId,
      function_id: functionId,
      data: { parameters },
      timestamp: new Date().toISOString(),
    };

    // Use dynamic endpoint from auth response, fallback to config
    const endpoint =
      functionExecuteEndpoint || config.endpoints.functionExecute;

    return this.fetch<FunctionExecuteResponse>(
      endpoint,
      {
        method: "POST",
        body: JSON.stringify(request),
      },
      true,
      bearerToken
    );
  }

  async executeBulk(
    companyId: string,
    endpointId: string,
    bearerToken: string,
    executions: Array<{
      functionId: number;
      parameters: Record<string, any>;
      cellAddress?: string;
    }>,
    functionExecuteEndpoint?: string
  ): Promise<BulkFunctionExecuteResponse> {
    const request: BulkFunctionExecuteRequest = {
      company_id: companyId,
      endpoint_id: endpointId,
      executions: executions.map((exec) => ({
        function_id: exec.functionId,
        data: { parameters: exec.parameters },
        cell_address: exec.cellAddress,
      })),
      timestamp: new Date().toISOString(),
    };

    // Use dynamic endpoint from auth response, fallback to config
    const endpoint =
      functionExecuteEndpoint || config.endpoints.functionExecute;

    return this.fetch<BulkFunctionExecuteResponse>(
      endpoint,
      {
        method: "POST",
        body: JSON.stringify(request),
      },
      true,
      bearerToken
    );
  }

  async getAddinConfiguration(
    companyId: string,
    endpointId: string,
    bearerToken: string,
    addinConfigEndpoint?: string
  ): Promise<AddinConfigurationResponse> {
    const request: AddinConfigurationRequest = {
      company_id: companyId,
      endpoint_id: endpointId,
    };

    // Use dynamic endpoint from auth response, fallback to config
    const endpoint = addinConfigEndpoint || config.endpoints.addinConfiguration;

    return this.fetch<AddinConfigurationResponse>(
      endpoint,
      {
        method: "POST",
        body: JSON.stringify(request),
      },
      true,
      bearerToken
    );
  }

  async healthCheck(): Promise<{ success: boolean }> {
    return this.fetch<{ success: boolean }>(config.endpoints.healthCheck, {
      method: "GET",
    });
  }
}

export default new ApiClient();
