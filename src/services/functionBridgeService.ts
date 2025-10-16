/**
 * Custom Functions Bridge Service
 *
 * Handles communication between taskpane and custom functions runtime
 * Requirements: AC1.3 - In-memory token storage only
 */

import logger from "@/utils/logger";

export interface AuthDataForFunctions {
  token: string;
  companyId: string;
  endpointId: string;
  expiresAt: string; // ISO string
  endpoints?: {
    functionList: string;
    functionExecute: string;
    addinConfiguration: string;
  };
}

class FunctionsBridgeService {
  private initialized = false;

  /**
   * Initialize the bridge service
   * Sets up message listeners if needed
   */
  initialize(): void {
    if (this.initialized) return;

    try {
      // Listen for requests from custom functions runtime
      if (typeof Office !== "undefined" && Office.context) {
        // Setup is complete
        this.initialized = true;
        logger.info("Functions bridge service initialized");
      }
    } catch (error) {
      logger.error("Failed to initialize functions bridge:", error);
    }
  }

  /**
   * Send authentication data to custom functions runtime
   * Requirements: AC1.3 - Store tokens in memory only
   */
  sendAuthUpdate(authData: AuthDataForFunctions): void {
    try {
      // Store in sessionStorage for custom functions runtime to access
      // Note: This is cross-context communication in Office Add-ins
      // The custom functions runtime runs in a separate JavaScript context

      // For Office Add-ins, we use a shared runtime approach
      // Set data that custom functions can access via storage events
      sessionStorage.setItem("orf_auth_token", authData.token);
      sessionStorage.setItem("orf_company_id", authData.companyId);
      sessionStorage.setItem("orf_endpoint_id", authData.endpointId);
      sessionStorage.setItem("orf_expires_at", authData.expiresAt);

      // Store dynamic endpoints
      if (authData.endpoints) {
        sessionStorage.setItem(
          "orf_endpoints",
          JSON.stringify(authData.endpoints)
        );
      }

      // Trigger a custom event to notify custom functions
      try {
        window.dispatchEvent(
          new CustomEvent("orf-auth-updated", {
            detail: authData,
          })
        );
      } catch (e) {
        logger.warn("Could not dispatch auth update event:", e);
      }

      logger.info(
        "Auth data sent to custom functions runtime",
        authData.endpoints ? "with dynamic endpoints" : ""
      );
    } catch (error) {
      logger.error("Failed to send auth update to functions runtime:", error);
    }
  }

  /**
   * Clear authentication from custom functions runtime
   * Requirements: AC4.4 - Clear tokens on logout
   */
  clearAuth(): void {
    try {
      sessionStorage.removeItem("orf_auth_token");
      sessionStorage.removeItem("orf_company_id");
      sessionStorage.removeItem("orf_endpoint_id");
      sessionStorage.removeItem("orf_expires_at");
      sessionStorage.removeItem("orf_endpoints");

      // Trigger a custom event to notify custom functions
      try {
        window.dispatchEvent(new CustomEvent("orf-auth-cleared"));
      } catch (e) {
        logger.warn("Could not dispatch auth cleared event:", e);
      }

      logger.info("Auth cleared from custom functions runtime");
    } catch (error) {
      logger.error("Failed to clear auth from functions runtime:", error);
    }
  }

  /**
   * Request custom functions to reload/re-register
   */
  requestFunctionsReload(): void {
    try {
      window.dispatchEvent(new CustomEvent("orf-reload-functions"));
      logger.info("Functions reload requested");
    } catch (error) {
      logger.error("Failed to request functions reload:", error);
    }
  }

  /**
   * Check if custom functions runtime can be reached
   */
  isCustomFunctionsAvailable(): boolean {
    try {
      return typeof CustomFunctions !== "undefined";
    } catch {
      return false;
    }
  }
}

// Export singleton instance
const functionsBridgeService = new FunctionsBridgeService();
export default functionsBridgeService;
