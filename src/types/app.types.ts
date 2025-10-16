export interface AuthToken {
  bearerToken: string;
  refreshToken: string;
  endpointId: string;
  companyId: string;
  companyName: string;
  companyLogo?: string;
  createdAt: Date;
  expiresAt: Date;
  // Dynamic endpoints from API response
  endpoints?: {
    functionList: string;
    functionExecute: string;
    addinConfiguration: string;
  };
}

export interface LicenseInfo {
  licenseKey: string;
  companyName: string;
  companyLogo?: string;
  isValid: boolean;
}

export interface AddinConfig {
  tokenExpiryMinutes: number;
  requestTimeoutMs: number;
  rateLimitPerMinute: number;
  maxBulkExecutions: number;
}

export type TabType = "dashboard" | "license";

export interface AppState {
  currentTab: TabType;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  licenseInfo: LicenseInfo | null;
}

export interface CustomFunctionDefinition {
  id: number;
  name: string;
  description: string;
  parameters: Array<{
    name: string;
    type: "string" | "number" | "boolean" | "any";
    description?: string;
  }>;
  result: {
    type: "string" | "number" | "boolean" | "any";
  };
}
