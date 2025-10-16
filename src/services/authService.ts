import apiClient from "./apiClient";
import functionsBridgeService from "./functionBridgeService";
import {
  storeLicenseCredentials,
  getLicenseCredentials,
  clearLicenseCredentials,
} from "@/utils/storage";
import logger from "@/utils/logger";
import config from "@/config/config";
import type { AuthToken, AddinConfig } from "@/types/app.types";

/**
 * Authentication Service
 *
 * CRITICAL SECURITY REQUIREMENTS:
 * - AC1.3: Store tokens in MEMORY ONLY (not localStorage/sessionStorage)
 * - AC4.4: Clear tokens immediately on logout/failure
 * - AC1.3: Auto-refresh tokens 5 minutes before expiry
 * - AC4.2: Only license credentials stored encrypted (companyId, licenseKey)
 */
class AuthService {
  // ========== IN-MEMORY TOKEN STORAGE ==========
  // Requirements AC1.3: Tokens NEVER stored in localStorage/sessionStorage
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

  // New method to get auth data for functions bridge
  getAuthData(): AuthToken | null {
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
      const endpointInfo = data.endpoint_info;

      const expiresAt = new Date(sessionInfo.expires_at);

      // ========== STORE IN MEMORY ONLY ==========
      // Requirements AC1.3: NO localStorage for tokens!
      this.authToken = {
        bearerToken: sessionInfo.bearer_token,
        refreshToken: sessionInfo.bearer_token, // Use bearer_token as refresh token
        endpointId: sessionInfo.endpoint_id,
        companyId,
        companyName: licenseInfo.company_name,
        companyLogo: licenseInfo.company_logo_url,
        createdAt: new Date(),
        expiresAt,
        // Store dynamic endpoints from API response
        endpoints: {
          functionList: endpointInfo["function-list"],
          functionExecute: endpointInfo["function-execute"],
          addinConfiguration: endpointInfo["addin-configuration"],
        },
      };

      // ONLY save encrypted license credentials (Requirements AC4.2)
      if (saveCredentials) {
        await storeLicenseCredentials({ licenseKey, companyId });
      }

      // ========== SEND TO CUSTOM FUNCTIONS RUNTIME ==========
      // Requirements: Custom functions need auth to execute
      // Using sessionStorage ONLY for cross-context communication in Office Add-ins
      functionsBridgeService.sendAuthUpdate({
        token: sessionInfo.bearer_token,
        companyId,
        endpointId: sessionInfo.endpoint_id,
        expiresAt: expiresAt.toISOString(),
        // Send dynamic endpoints to custom functions
        endpoints: {
          functionList: endpointInfo["function-list"],
          functionExecute: endpointInfo["function-execute"],
          addinConfiguration: endpointInfo["addin-configuration"],
        },
      });

      // Fetch add-in configuration
      await this.fetchAddinConfiguration();

      // Schedule automatic token refresh (Requirements AC1.3)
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
      await clearLicenseCredentials();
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
        this.authToken.bearerToken,
        this.authToken.endpoints?.addinConfiguration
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

    // Requirements AC1.3: Refresh token 5 minutes before expiry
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
      // Token already past refresh time, refresh immediately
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

      // Update token in memory only
      this.authToken.bearerToken = response.data.access_token;
      this.authToken.createdAt = createdAt;
      this.authToken.expiresAt = expiresAt;

      // Update custom functions runtime with new token
      functionsBridgeService.sendAuthUpdate({
        token: response.data.access_token,
        companyId: this.authToken.companyId,
        endpointId: this.authToken.endpointId,
        expiresAt: expiresAt.toISOString(),
        // Keep existing endpoints
        endpoints: this.authToken.endpoints,
      });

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
    // Requirements AC4.4: Clear all in-memory tokens
    this.authToken = null;
    this.addinConfig = null;

    if (this.refreshTimeoutId) {
      clearTimeout(this.refreshTimeoutId);
      this.refreshTimeoutId = null;
    }

    // Clear auth from custom functions runtime
    functionsBridgeService.clearAuth();

    logger.info("Session cleared from memory");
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
    // Requirements AC1.4: Mask license key except last 4 characters
    if (licenseKey.length <= 4) {
      return licenseKey;
    }

    const lastFour = licenseKey.slice(-4);
    const masked = "*".repeat(Math.min(licenseKey.length - 4, 12));
    return `${masked}${lastFour}`;
  }
}

export default new AuthService();
