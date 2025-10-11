import apiClient from "./apiClient";
import {
  storeLicenseCredentials,
  getLicenseCredentials,
  clearLicenseCredentials,
} from "@/utils/storage";
import logger from "@/utils/logger";
import config from "@/config/config";
import type { AuthToken, AddinConfig } from "@/types/app.types";

class AuthService {
  private authToken: AuthToken | null = null;
  private addinConfig: AddinConfig | null = null;
  private refreshTimeoutId: NodeJS.Timeout | null = null;
  private listeners: Set<() => void> = new Set();

  subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notifyListeners(): void {
    this.listeners.forEach((callback) => callback());
  }

  getAuthToken(): AuthToken | null {
    return this.authToken;
  }

  getAddinConfig(): AddinConfig | null {
    return this.addinConfig;
  }

  isAuthenticated(): boolean {
    if (!this.authToken) {
      return false;
    }

    const now = new Date();
    const bufferTime = 5 * 60 * 1000; // 5 minutes
    return this.authToken.expiresAt.getTime() > now.getTime() + bufferTime;
  }

  async authenticate(
    licenseKey: string,
    companyId: string,
    saveCredentials = true
  ): Promise<void> {
    try {
      logger.info("Authenticating with license credentials");

      const response = await apiClient.authenticate(licenseKey, companyId);

      if (!response.success) {
        throw new Error(response.message || "Authentication failed");
      }

      const { data } = response;

      const sessionInfo = data.session_info;
      const licenseInfo = data.license_info;

      const expiresAt = new Date(sessionInfo.expires_at);

      this.authToken = {
        bearerToken: sessionInfo.bearer_token,
        refreshToken: sessionInfo.bearer_token, // Use bearer_token as refresh token
        endpointId: sessionInfo.endpoint_id,
        companyId,
        companyName: licenseInfo.company_name,
        companyLogo: licenseInfo.company_logo_url,
        createdAt: new Date(),
        expiresAt,
      };

      if (saveCredentials) {
        await storeLicenseCredentials({ licenseKey, companyId });
      }

      localStorage.setItem("orf_auth_token", sessionInfo.bearer_token);
      localStorage.setItem("orf_company_id", companyId);
      localStorage.setItem("orf_endpoint_id", sessionInfo.endpoint_id);

      await this.fetchAddinConfiguration();

      this.scheduleTokenRefresh();

      logger.info("Authentication successful");
      this.notifyListeners();
    } catch (error) {
      logger.error("Authentication failed", error);
      this.clearSession();
      throw error;
    }
  }

  async authenticateWithStoredCredentials(): Promise<boolean> {
    try {
      const credentials = await getLicenseCredentials();

      if (!credentials) {
        logger.info("No stored credentials found");
        return false;
      }

      await this.authenticate(
        credentials.licenseKey,
        credentials.companyId,
        false
      );
      return true;
    } catch (error) {
      logger.error("Authentication with stored credentials failed", error);
      clearLicenseCredentials();
      return false;
    }
  }

  private async fetchAddinConfiguration(): Promise<void> {
    if (!this.authToken) {
      return;
    }

    try {
      const response = await apiClient.getAddinConfiguration(
        this.authToken.companyId,
        this.authToken.endpointId,
        this.authToken.bearerToken
      );

      if (response.success) {
        this.addinConfig = {
          tokenExpiryMinutes: response.data.token_expiry_minutes,
          requestTimeoutMs: response.data.request_timeout_ms,
          rateLimitPerMinute: response.data.rate_limit_per_minute,
          maxBulkExecutions: response.data.max_bulk_executions,
        };
        logger.info("Add-in configuration fetched", this.addinConfig);
      }
    } catch (error) {
      logger.warn(
        "Failed to fetch add-in configuration, using defaults",
        error
      );
    }
  }

  private scheduleTokenRefresh(): void {
    if (this.refreshTimeoutId) {
      clearTimeout(this.refreshTimeoutId);
    }

    if (!this.authToken) {
      return;
    }

    const refreshMinutes = config.tokenRefreshMinutesBeforeExpiry;
    const refreshTime = new Date(
      this.authToken.expiresAt.getTime() - refreshMinutes * 60 * 1000
    );

    const msUntilRefresh = refreshTime.getTime() - Date.now();

    if (msUntilRefresh > 0) {
      logger.info(
        `Token refresh scheduled in ${Math.round(
          msUntilRefresh / 60000
        )} minutes`
      );

      this.refreshTimeoutId = setTimeout(() => {
        this.refreshToken();
      }, msUntilRefresh);
    } else {
      this.refreshToken();
    }
  }

  async refreshToken(): Promise<void> {
    if (!this.authToken) {
      logger.warn("Cannot refresh token: not authenticated");
      return;
    }

    try {
      logger.info("Refreshing authentication token");

      const response = await apiClient.refreshToken(
        this.authToken.companyId,
        this.authToken.endpointId
      );

      if (!response.success) {
        throw new Error(response.message || "Token refresh failed");
      }

      const createdAt = new Date();
      const expiresAt = new Date(
        createdAt.getTime() + response.data.expires_in * 1000
      );

      this.authToken.bearerToken = response.data.access_token;
      this.authToken.createdAt = createdAt;
      this.authToken.expiresAt = expiresAt;

      this.scheduleTokenRefresh();

      logger.info("Token refreshed successfully");
      this.notifyListeners();
    } catch (error) {
      logger.error("Token refresh failed, attempting re-authentication", error);

      const success = await this.authenticateWithStoredCredentials();

      if (!success) {
        this.clearSession();
        this.notifyListeners();
        throw new Error("Session expired. Please log in again.");
      }
    }
  }

  logout(): void {
    logger.info("User logging out");
    clearLicenseCredentials();
    this.clearSession();
    this.notifyListeners();
  }

  private clearSession(): void {
    this.authToken = null;
    this.addinConfig = null;

    if (this.refreshTimeoutId) {
      clearTimeout(this.refreshTimeoutId);
      this.refreshTimeoutId = null;
    }

    localStorage.removeItem("orf_auth_token");
    localStorage.removeItem("orf_company_id");
    localStorage.removeItem("orf_endpoint_id");
  }

  async getStoredLicenseKey(): Promise<string | null> {
    try {
      const credentials = await getLicenseCredentials();
      return credentials?.licenseKey || null;
    } catch (error) {
      logger.error("Failed to retrieve stored license key", error);
      // Clear corrupted data
      try {
        await clearLicenseCredentials();
        logger.info("Cleared corrupted license credentials");
      } catch (clearError) {
        logger.error("Failed to clear corrupted credentials", clearError);
      }
      return null;
    }
  }

  getMaskedLicenseKey(licenseKey: string): string {
    if (licenseKey.length <= 4) {
      return licenseKey;
    }

    const lastFour = licenseKey.slice(-4);
    const masked = "*".repeat(Math.min(licenseKey.length - 4, 12));
    return `${masked}${lastFour}`;
  }
}

export default new AuthService();
