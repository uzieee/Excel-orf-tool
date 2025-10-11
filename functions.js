const CONFIG = {
  apiRootUrl: "https://zpdwekrejwwncdikouve.supabase.co/functions/v1",
  endpoints: {
    auth: "/auth-endpoint",
    refreshToken: "/refresh-token",
    functionList: "/api-gateway/api/v1/function-list",
    functionExecute: "/api-gateway/api/v1/function-execute",
    functionExecuteBulk: "/api-gateway/api/v1/function-execute-bulk",
    addinConfiguration: "/api-gateway/api/v1/addin-configuration",
    healthCheck: "/health-check",
  },
  timeout: 10000,
  retryAttempts: 3,
};

class EncryptedStorage {
  static async encrypt(text, password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveBits", "deriveKey"]
    );
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const derivedKey = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: salt, iterations: 100000, hash: "SHA-256" },
      key,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"]
    );
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv },
      derivedKey,
      data
    );
    const combined = new Uint8Array(
      salt.length + iv.length + encrypted.byteLength
    );
    combined.set(salt);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(encrypted), salt.length + iv.length);
    return btoa(String.fromCharCode(...combined));
  }

  static async decrypt(encryptedData, password) {
    try {
      const encoder = new TextEncoder();
      const combined = new Uint8Array(
        atob(encryptedData)
          .split("")
          .map((c) => c.charCodeAt(0))
      );
      const salt = combined.slice(0, 16);
      const iv = combined.slice(16, 28);
      const encrypted = combined.slice(28);
      const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        { name: "PBKDF2" },
        false,
        ["deriveBits", "deriveKey"]
      );
      const derivedKey = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: salt, iterations: 100000, hash: "SHA-256" },
        key,
        { name: "AES-GCM", length: 256 },
        false,
        ["decrypt"]
      );
      const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv },
        derivedKey,
        encrypted
      );
      return new TextDecoder().decode(decrypted);
    } catch (error) {
      throw new Error("Decryption failed");
    }
  }

  static async storeLicenseCredentials(licenseKey, companyId) {
    const password = "orf-tool-secure-key-2024";
    const encryptedKey = await this.encrypt(licenseKey, password);
    const encryptedId = await this.encrypt(companyId, password);
    localStorage.setItem("orf_license_key", encryptedKey);
    localStorage.setItem("orf_company_id", encryptedId);
  }

  static async getLicenseCredentials() {
    try {
      const password = "orf-tool-secure-key-2024";
      const encryptedKey = localStorage.getItem("orf_license_key");
      const encryptedId = localStorage.getItem("orf_company_id");
      if (!encryptedKey || !encryptedId) return null;
      const licenseKey = await this.decrypt(encryptedKey, password);
      const companyId = await this.decrypt(encryptedId, password);
      return { licenseKey, companyId };
    } catch (error) {
      localStorage.removeItem("orf_license_key");
      localStorage.removeItem("orf_company_id");
      return null;
    }
  }
}

class AuthService {
  constructor() {
    this.authToken = null;
    this.endpointId = null;
    this.companyId = null;
    this.expiresAt = null;
    this.createdAt = null;
  }

  async authenticate(licenseKey, companyId) {
    try {
      const response = await fetch(
        `${CONFIG.apiRootUrl}${CONFIG.endpoints.auth}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            license_code: licenseKey,
            company_id: companyId,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Invalid credentials");
      }

      const data = await response.json();
      const sessionInfo = data.data.session_info;
      const licenseInfo = data.data.license_info;

      this.authToken = sessionInfo.bearer_token;
      this.endpointId = sessionInfo.endpoint_id;
      this.companyId = companyId;
      this.createdAt = new Date();
      this.expiresAt = new Date(sessionInfo.expires_at);

      localStorage.setItem("orf_auth_token", sessionInfo.bearer_token);
      localStorage.setItem("orf_company_id", companyId);
      localStorage.setItem("orf_endpoint_id", sessionInfo.endpoint_id);

      return {
        success: true,
        companyName: licenseInfo.company_name,
        companyLogo: licenseInfo.company_logo_url,
        expiresAt: this.expiresAt,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  clearSession() {
    this.authToken = null;
    this.endpointId = null;
    this.companyId = null;
    this.expiresAt = null;
    this.createdAt = null;

    localStorage.removeItem("orf_auth_token");
    localStorage.removeItem("orf_company_id");
    localStorage.removeItem("orf_endpoint_id");
  }
}

class FunctionService {
  constructor(authService) {
    this.authService = authService;
    this.functions = [];
    this.cache = new Map();
  }

  async fetchFunctions() {
    if (!this.authService.authToken) {
      throw new Error("Not authenticated");
    }

    try {
      const response = await fetch(
        `${CONFIG.apiRootUrl}${CONFIG.endpoints.functionList}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.authService.authToken}`,
          },
          body: JSON.stringify({
            company_id: this.authService.companyId,
            endpoint_id: this.authService.endpointId,
            format: "excel-manifest",
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch functions");
      }

      const data = await response.json();
      this.functions = data.data.functions || [];
      return this.functions;
    } catch (error) {
      this.functions = [];
      throw error;
    }
  }

  async executeFunction(functionId, parameters) {
    const authToken = localStorage.getItem("orf_auth_token");
    const companyId = localStorage.getItem("orf_company_id");
    const endpointId = localStorage.getItem("orf_endpoint_id");

    if (!authToken || !companyId || !endpointId) {
      throw new Error("Not authenticated for function execution");
    }

    try {
      const response = await fetch(
        `${CONFIG.apiRootUrl}${CONFIG.endpoints.functionExecute}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            company_id: companyId,
            endpoint_id: endpointId,
            function_id: functionId,
            data: { parameters: parameters },
            timestamp: new Date().toISOString(),
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Function execution failed");
      }

      const data = await response.json();
      return data.data.result;
    } catch (error) {
      throw error;
    }
  }
}

class ORFTool {
  constructor() {
    this.authService = new AuthService();
    this.functionService = new FunctionService(this.authService);
    this.isAuthenticated = false;
    this.companyInfo = null;
  }

  async initialize() {
    console.log("ORF Tool initializing...");

    const credentials = await EncryptedStorage.getLicenseCredentials();
    if (credentials) {
      console.log("Found stored credentials, attempting authentication...");
      const result = await this.authService.authenticate(
        credentials.licenseKey,
        credentials.companyId
      );
      if (result.success) {
        this.isAuthenticated = true;
        this.companyInfo = result;
        await this.loadFunctions();
        console.log("ORF Tool initialized successfully!");
        return { success: true, message: "Functions loaded" };
      }
    }

    return { success: false, message: "Authentication required" };
  }

  async loadFunctions() {
    try {
      const functions = await this.functionService.fetchFunctions();
      console.log(`Loaded ${functions.length} functions from API`);
      return functions;
    } catch (error) {
      console.error("Failed to load functions:", error);
      return [];
    }
  }

  getFunctions() {
    return this.functionService.functions;
  }

  async testFunction(functionName, parameters) {
    if (!this.isAuthenticated) {
      throw new Error("Not authenticated");
    }

    const func = this.functionService.functions.find(
      (f) => f.name === functionName
    );
    if (!func) {
      throw new Error(`Function ${functionName} not found`);
    }

    return await this.functionService.executeFunction(func.id, parameters);
  }
}

let orftool = new ORFTool();

orftool
  .initialize()
  .then(() => {
    console.log("ORF Tool ready for custom functions");
  })
  .catch((error) => {
    console.error("ORF Tool initialization failed:", error);
  });

function SUMOFTHREE(num1, num2, num3) {
  console.log(`SUMOFTHREE called: ${num1} + ${num2} + ${num3}`);
  return num1 + num2 + num3;
}

function TESTYEAR(year) {
  console.log(`TESTYEAR called: ${year}`);
  return year * 2;
}

function HEALTH() {
  console.log("HEALTH called");
  return "ORF Tool is working!";
}

function LICENSESTATUS() {
  console.log("LICENSESTATUS called");
  return "Licensed - Authenticated";
}

Office.onReady(() => {
  console.log("Office.js ready, registering custom functions...");

  CustomFunctions.associate("SUMOFTHREE", function (num1, num2, num3) {
    console.log("ORF.SUMOFTHREE executing with:", num1, num2, num3);
    return SUMOFTHREE(num1, num2, num3);
  });

  CustomFunctions.associate("TESTYEAR", function (year) {
    console.log("ORF.TESTYEAR executing with:", year);
    return TESTYEAR(year);
  });

  CustomFunctions.associate("HEALTH", function () {
    console.log("ORF.HEALTH executing");
    return "ORF Tool is working!";
  });

  CustomFunctions.associate("LICENSESTATUS", function () {
    console.log("ORF.LICENSESTATUS executing");
    return "Licensed - Authenticated";
  });

  setTimeout(async () => {
    try {
      console.log("Attempting to register dynamic ORF custom functions...");

      const authToken = localStorage.getItem("orf_auth_token");
      const companyId = localStorage.getItem("orf_company_id");
      const endpointId = localStorage.getItem("orf_endpoint_id");

      if (!authToken || !companyId || !endpointId) {
        console.warn(
          "Authentication tokens not found in localStorage. Dynamic functions will not be registered."
        );
        console.log("Static functions are still available.");
        return;
      }

      const response = await fetch(
        `${CONFIG.apiRootUrl}${CONFIG.endpoints.functionList}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            company_id: companyId,
            endpoint_id: endpointId,
            format: "excel-manifest",
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || "Failed to fetch dynamic functions"
        );
      }

      const { data } = await response.json();
      const functions = data.functions;

      if (!functions || functions.length === 0) {
        console.log("No dynamic functions returned from API.");
        console.log("Static functions are still available.");
        return;
      }

      console.log(
        `Successfully fetched ${functions.length} dynamic functions from API`
      );

      functions.forEach((func) => {
        const excelFunctionName = func.name.toUpperCase();
        console.log(`Registering dynamic function: ${excelFunctionName}`);

        CustomFunctions.associate(excelFunctionName, async function (...args) {
          try {
            console.log(`${excelFunctionName} called with args:`, args);

            const parameters = {};
            func.parameters.forEach((param, index) => {
              parameters[param.name] = args[index];
            });

            const executeResponse = await fetch(
              `${CONFIG.apiRootUrl}${CONFIG.endpoints.functionExecute}`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${authToken}`,
                },
                body: JSON.stringify({
                  company_id: companyId,
                  endpoint_id: endpointId,
                  function_id: func.id,
                  data: { parameters: parameters },
                  timestamp: new Date().toISOString(),
                }),
              }
            );

            if (!executeResponse.ok) {
              const errorData = await executeResponse.json();
              throw new Error(errorData.message || "Function execution failed");
            }

            const resultData = await executeResponse.json();
            const result = resultData.data.result;

            console.log(`${excelFunctionName} result:`, result);
            return result;
          } catch (error) {
            console.error(`Error in ${excelFunctionName}:`, error);
            return `#ERROR: ${error.message}`;
          }
        });
      });

      console.log(
        `Successfully registered ${functions.length} dynamic functions from API!`
      );
    } catch (error) {
      console.error("Error registering dynamic functions:", error);
      console.log("Static functions are still available.");
    }
  }, 3000); // Wait 3 seconds for initialization
});

async function authenticate(licenseKey, companyId) {
  if (!licenseKey || !companyId) {
    console.log("License key and company ID are required for authentication");
    return { success: false, error: "License key and company ID are required" };
  }

  const result = await orftool.authService.authenticate(licenseKey, companyId);
  if (result.success) {
    orftool.isAuthenticated = true;
    orftool.companyInfo = result;
    await orftool.loadFunctions();
    console.log("Authentication successful!");
  }
  return result;
}

window.authenticate = authenticate;
window.orftool = orftool;
