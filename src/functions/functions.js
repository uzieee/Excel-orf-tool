import config from "../config/config";

const logger = {
  info: (message, ...args) =>
    console.log(`[ORF FUNCTIONS] ${message}`, ...args),
  error: (message, ...args) =>
    console.error(`[ORF FUNCTIONS ERROR] ${message}`, ...args),
  warn: (message, ...args) =>
    console.warn(`[ORF FUNCTIONS WARN] ${message}`, ...args),
};

logger.info("Custom functions script loaded in custom functions runtime");

try {
  // ========== SECURE IN-MEMORY SESSION STORAGE ==========
  const sessionStorage = {
    token: null,
    companyId: null,
    endpointId: null,
    expiresAt: null,
    functionMap: null,
    functionMapKey: null,
    endpoints: {
      functionList: null,
      functionExecute: null,
      addinConfiguration: null,
    },
  };

  // Listen for messages from taskpane to receive auth data
  Office.onReady(() => {
    logger.info("Office.js ready in custom functions runtime");

    try {
      // Prefer OfficeRuntime.storage (shared) first
      (async () => {
        try {
          if (typeof OfficeRuntime !== "undefined" && OfficeRuntime.storage) {
            const shared = await OfficeRuntime.storage.getItem("orf_auth");
            if (shared) {
              try {
                const parsed = JSON.parse(shared);
                if (
                  parsed &&
                  parsed.token &&
                  parsed.companyId &&
                  parsed.endpointId
                ) {
                  sessionStorage.token = parsed.token;
                  sessionStorage.companyId = parsed.companyId;
                  sessionStorage.endpointId = parsed.endpointId;
                  sessionStorage.expiresAt = parsed.expiresAt
                    ? new Date(parsed.expiresAt)
                    : null;
                  if (parsed.endpoints) {
                    sessionStorage.endpoints.functionList =
                      parsed.endpoints.functionList;
                    sessionStorage.endpoints.functionExecute =
                      parsed.endpoints.functionExecute;
                    sessionStorage.endpoints.addinConfiguration =
                      parsed.endpoints.addinConfiguration;
                  }
                  logger.info("Loaded auth from OfficeRuntime.storage");
                  triggerRebind();
                }
              } catch (e) {
                logger.warn(
                  "Failed parsing or using orf_auth from storage:",
                  e
                );
              }
            }
          }
        } catch (e) {
          logger.warn("OfficeRuntime.storage.getItem failed:", e);
        }
      })();

      const token = window.sessionStorage.getItem("orf_auth_token");
      const companyId = window.sessionStorage.getItem("orf_company_id");
      const endpointId = window.sessionStorage.getItem("orf_endpoint_id");
      const expiresAt = window.sessionStorage.getItem("orf_expires_at");
      const endpoints = window.sessionStorage.getItem("orf_endpoints");

      if (token && companyId && endpointId) {
        sessionStorage.token = token;
        sessionStorage.companyId = companyId;
        sessionStorage.endpointId = endpointId;
        sessionStorage.expiresAt = expiresAt ? new Date(expiresAt) : null;

        if (endpoints) {
          try {
            const parsedEndpoints = JSON.parse(endpoints);
            sessionStorage.endpoints.functionList =
              parsedEndpoints.functionList;
            sessionStorage.endpoints.functionExecute =
              parsedEndpoints.functionExecute;
            sessionStorage.endpoints.addinConfiguration =
              parsedEndpoints.addinConfiguration;
            logger.info(
              "Loaded dynamic endpoints from sessionStorage:",
              parsedEndpoints
            );
          } catch (e) {
            logger.warn("Failed to parse endpoints from sessionStorage:", e);
          }
        }

        logger.info("Auth loaded from sessionStorage");
        triggerRebind();
      }
    } catch (e) {
      logger.warn("Failed to load auth from sessionStorage:", e);
    }

    try {
      Office.context.ui.messageParent(
        JSON.stringify({
          type: "REQUEST_AUTH_STATE",
        })
      );
    } catch (e) {
      logger.warn("Cannot message parent (normal if taskpane not open):", e);
    }
  });

  if (typeof Office !== "undefined" && Office.context && Office.context.ui) {
    Office.context.ui.addHandlerAsync(
      Office.EventType.DialogParentMessageReceived,
      (arg) => {
        try {
          const message = JSON.parse(arg.message);

          if (message.type === "AUTH_UPDATE") {
            logger.info("Received auth update from taskpane");
            sessionStorage.token = message.token;
            sessionStorage.companyId = message.companyId;
            sessionStorage.endpointId = message.endpointId;
            sessionStorage.expiresAt = message.expiresAt
              ? new Date(message.expiresAt)
              : null;

            if (message.endpoints) {
              sessionStorage.endpoints.functionList =
                message.endpoints.functionList;
              sessionStorage.endpoints.functionExecute =
                message.endpoints.functionExecute;
              sessionStorage.endpoints.addinConfiguration =
                message.endpoints.addinConfiguration;
              logger.info(
                "Dynamic endpoints stored:",
                sessionStorage.endpoints
              );
            }

            sessionStorage.functionMap = null;
            sessionStorage.functionMapKey = null;
            triggerRebind();
          } else if (message.type === "AUTH_CLEARED") {
            logger.info("Auth cleared by taskpane");
            clearSessionData();
          }
        } catch (e) {
          logger.error("Failed to process message from taskpane:", e);
        }
      }
    );
  }

  function clearSessionData() {
    sessionStorage.token = null;
    sessionStorage.companyId = null;
    sessionStorage.endpointId = null;
    sessionStorage.expiresAt = null;
    sessionStorage.functionMap = null;
    sessionStorage.functionMapKey = null;
    sessionStorage.endpoints.functionList = null;
    sessionStorage.endpoints.functionExecute = null;
    sessionStorage.endpoints.addinConfiguration = null;
    logger.info("Session data cleared from memory");
  }

  // ========== HEALTH CHECK FUNCTION ==========
  CustomFunctions.associate("HEALTH", function () {
    logger.info("HEALTH called");
    return "ORF Tool is working!";
  });

  // ========== UTILITY ==========
  function generateNumericId(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    const numericId = Math.abs(hash);
    logger.info(`Generated ID for "${str}": ${numericId}`);
    return numericId;
  }

  // ========== AUTH CONTEXT ==========
  async function getAuthContext() {
    if (
      !sessionStorage.token ||
      !sessionStorage.companyId ||
      !sessionStorage.endpointId
    ) {
      throw new Error(
        "Not authenticated - please authenticate in the taskpane"
      );
    }

    if (sessionStorage.expiresAt) {
      const now = new Date();
      if (now >= sessionStorage.expiresAt) {
        clearSessionData();
        throw new Error("Token expired - please re-authenticate");
      }
    }

    return {
      token: sessionStorage.token,
      companyId: sessionStorage.companyId,
      endpointId: sessionStorage.endpointId,
    };
  }

  // ========== FUNCTION LIST FETCHING (FIXED) ==========
  async function fetchFunctionListMap(auth) {
    const cacheKey = `${auth.companyId}_${auth.endpointId}`;

    if (
      sessionStorage.functionMap &&
      sessionStorage.functionMapKey === cacheKey
    ) {
      logger.info("Using in-memory cached function map");
      return sessionStorage.functionMap;
    }

    // Try localStorage first to avoid API call on first execution
    try {
      const localKey = `orf_functions_raw_${auth.companyId}_${auth.endpointId}`;
      const cached = localStorage.getItem(localKey);
      if (cached) {
        try {
          const functions = JSON.parse(cached);
          if (Array.isArray(functions) && functions.length > 0) {
            logger.info(
              `Using localStorage cached functions (${functions.length} entries)`
            );
            const map = {};
            for (const f of functions) {
              if (!f || !f.name) continue;
              const numericId =
                f.function_id || f.id || generateNumericId(f.name);
              const sanitizedName = String(f.name)
                .toUpperCase()
                .replace(/\./g, "_")
                .replace(/[^A-Z0-9_]/g, "");
              const entry = {
                id: numericId,
                name: sanitizedName,
                originalName: f.name,
                description: f.description || "",
                params: Array.isArray(f.parameters)
                  ? f.parameters.map((p) => ({
                      name: String(p.name),
                      type: p.type || "any",
                      description: p.description || "",
                      optional: p.optional === true,
                    }))
                  : [],
                options: f.options || {},
                namespace: "",
              };
              map[sanitizedName] = entry;
              const originalUpper = String(f.name).toUpperCase();
              if (!map[originalUpper]) {
                map[originalUpper] = entry;
              }
              if (sanitizedName.includes("_")) {
                const parts = sanitizedName.split("_");
                const shortName = parts[parts.length - 1];
                if (shortName && shortName.length > 1 && !map[shortName]) {
                  map[shortName] = entry;
                }
              }
            }
            sessionStorage.functionMap = map;
            sessionStorage.functionMapKey = cacheKey;
            logger.info(
              `Function map loaded from localStorage with ${Object.keys(map).length} entries`
            );
            return map;
          }
        } catch (e) {
          logger.warn("Failed to parse localStorage functions cache:", e);
        }
      }
    } catch (e) {
      logger.warn("localStorage not available:", e);
    }

    logger.info("Fetching function list from API");
    const endpoint =
      sessionStorage.endpoints.functionList || config.endpoints.functionList;
    const url = `${config.apiRootUrl}${endpoint}`;
    logger.info(`Using endpoint: ${endpoint}`);

    const body = {
      company_id: auth.companyId,
      endpoint_id: auth.endpointId,
      format: "excel-manifest",
    };

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      config.requestTimeoutMs
    );

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(
          errorData.message ||
            `HTTP ${res.status}: Failed to load function list`
        );
      }

      const data = await res.json();
      if (!data || data.success === false) {
        throw new Error(data?.message || "Failed to load function list");
      }

      const list = (data.data && data.data.functions) || [];
      const namespace = (data.data && data.data.namespace) || "";
      logger.info(
        `Loaded ${list.length} functions with namespace: "${namespace}"`
      );

      const map = {};
      for (const f of list) {
        if (!f || !f.name) continue;

        // Get numeric function_id from API (for backend execution)
        const numericId = f.function_id || f.id || generateNumericId(f.name);

        // Sanitize function name: replace dots with underscores, uppercase
        // "ORF.SUMOFTHREE" → "ORF_SUMOFTHREE"
        const sanitizedName = String(f.name)
          .toUpperCase()
          .replace(/\./g, "_")
          .replace(/[^A-Z0-9_]/g, "");

        logger.info(
          `Processing: ${f.name} → ${sanitizedName} (ID: ${numericId})`
        );

        const entry = {
          id: numericId,
          name: sanitizedName,
          originalName: f.name,
          description: f.description || "",
          params: Array.isArray(f.parameters)
            ? f.parameters.map((p) => ({
                name: String(p.name),
                type: p.type || "any",
                description: p.description || "",
                optional: p.optional === true,
              }))
            : [],
          options: f.options || {},
          namespace,
        };

        // Store with multiple variations for lookup
        map[sanitizedName] = entry;

        // Also store by original name (with dots)
        const originalUpper = String(f.name).toUpperCase();
        if (!map[originalUpper]) {
          map[originalUpper] = entry;
        }

        // Store short name (last part after underscore)
        if (sanitizedName.includes("_")) {
          const parts = sanitizedName.split("_");
          const shortName = parts[parts.length - 1];
          if (shortName && shortName.length > 1 && !map[shortName]) {
            map[shortName] = entry;
          }
        }
      }

      sessionStorage.functionMap = map;
      sessionStorage.functionMapKey = cacheKey;
      logger.info(
        `Function map created with ${Object.keys(map).length} entries`
      );
      return map;
    } catch (error) {
      clearTimeout(timeout);
      if (error.name === "AbortError")
        throw new Error("Request timeout - please check your connection");
      throw error;
    }
  }

  // ========== FUNCTION EXECUTION (FIXED) ==========
  async function executeByName(name, args) {
    const auth = await getAuthContext();
    const map = await fetchFunctionListMap(auth);
    const key = String(name || "").toUpperCase();
    const entry = map[key];

    if (!entry) {
      logger.error(`Function not found in map: ${key}`);
      throw new Error(`Function not found: ${name}`);
    }

    const endpoint =
      sessionStorage.endpoints.functionExecute ||
      config.endpoints.functionExecute;
    const url = `${config.apiRootUrl}${endpoint}`;
    logger.info(`Using execute endpoint: ${endpoint}`);

    let parameters = {};
    if (
      args.length === 1 &&
      typeof args[0] === "object" &&
      !Array.isArray(args[0])
    ) {
      parameters = args[0];
    } else if (entry.params?.length > 0) {
      const obj = {};
      for (let i = 0; i < entry.params.length; i++) {
        if (i < args.length) obj[entry.params[i].name] = args[i];
      }
      parameters = obj;
    } else {
      const obj = {};
      for (let i = 0; i < args.length; i++) obj[`param${i + 1}`] = args[i];
      parameters = obj;
    }

    const functionId = entry?.id || generateNumericId(name);

    const body = {
      company_id: auth.companyId,
      endpoint_id: auth.endpointId,
      function_id: functionId,
      data: { parameters },
      timestamp: new Date().toISOString(),
    };

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      config.requestTimeoutMs
    );

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);
      const data = await res.json();

      if (!res.ok) {
        const msg = data?.message || "Execution failed";
        throw new Error(msg);
      }

      let out = data?.data?.result ?? data?.data?.output;
      if (out && typeof out === "object" && out.result !== undefined)
        out = out.result;

      logger.info(`Function ${name} executed successfully:`, out);
      return out ?? "";
    } catch (error) {
      clearTimeout(timeout);
      if (error.name === "AbortError")
        throw new Error("Function execution timeout - please try again");
      throw error;
    }
  }

  // Helper: Execute using a known entry without re-fetching list
  async function executeByEntry(entry, args) {
    const auth = await getAuthContext();

    const endpoint =
      sessionStorage.endpoints.functionExecute ||
      config.endpoints.functionExecute;
    const url = `${config.apiRootUrl}${endpoint}`;
    logger.info(`Using execute endpoint: ${endpoint}`);

    let parameters = {};
    if (
      args.length === 1 &&
      typeof args[0] === "object" &&
      !Array.isArray(args[0])
    ) {
      parameters = args[0];
    } else if (entry.params?.length > 0) {
      const obj = {};
      for (let i = 0; i < entry.params.length; i++) {
        if (i < args.length) obj[entry.params[i].name] = args[i];
      }
      parameters = obj;
    } else {
      const obj = {};
      for (let i = 0; i < args.length; i++) obj[`param${i + 1}`] = args[i];
      parameters = obj;
    }

    const functionId =
      entry?.id || generateNumericId(entry.originalName || entry.name);

    const body = {
      company_id: auth.companyId,
      endpoint_id: auth.endpointId,
      function_id: functionId,
      data: { parameters },
      timestamp: new Date().toISOString(),
    };

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      config.requestTimeoutMs
    );

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);
      const data = await res.json();

      if (!res.ok) {
        const msg = data?.message || "Execution failed";
        throw new Error(msg);
      }

      let out = data?.data?.result ?? data?.data?.output;
      if (out && typeof out === "object" && out.result !== undefined)
        out = out.result;

      logger.info(`Function ${entry.name} executed successfully:`, out);
      return out ?? "";
    } catch (error) {
      clearTimeout(timeout);
      if (error.name === "AbortError")
        throw new Error("Function execution timeout - please try again");
      throw error;
    }
  }

  // ========== DYNAMIC FUNCTION REGISTRATION ==========
  async function registerDynamicFunctions() {
    try {
      const auth = await getAuthContext();
      const map = await fetchFunctionListMap(auth);

      let registeredCount = 0;
      const registered = new Set();

      for (const key of Object.keys(map)) {
        const entry = map[key];
        if (!entry || !entry.name) continue;
        if (registered.has(entry.name)) continue;
        registered.add(entry.name);

        const functionId = entry.name;
        const apiName = entry.originalName;

        try {
          CustomFunctions.associate(functionId, async function () {
            try {
              const args = Array.prototype.slice.call(arguments);
              logger.info(`Dynamic function ${functionId} called with:`, args);
              // Execute directly using the registered entry to avoid extra list fetch
              return await executeByEntry(entry, args);
            } catch (e) {
              logger.error(`${functionId} execution failed:`, e);
              return `#ERROR: ${e.message}`;
            }
          });

          // Also register ORF_ prefixed alias for convenience
          const alias = `ORF_${entry.name}`;
          if (!registered.has(alias)) {
            try {
              CustomFunctions.associate(alias, async function () {
                try {
                  const args = Array.prototype.slice.call(arguments);
                  logger.info(`Dynamic function ${alias} called with:`, args);
                  return await executeByEntry(entry, args);
                } catch (e) {
                  logger.error(`${alias} execution failed:`, e);
                  return `#ERROR: ${e.message}`;
                }
              });
              registered.add(alias);
            } catch (e) {
              logger.warn(`Alias registration failed for ${alias}:`, e);
            }
          }

          registeredCount++;
          logger.info(
            `Registered: ${functionId} → API: ${apiName} (ID: ${entry.id})`
          );
        } catch (e) {
          logger.error(`Failed to register ${functionId}:`, e);
        }
      }

      logger.info(`Registered ${registeredCount} dynamic functions`);
    } catch (e) {
      logger.warn(
        "Dynamic registration skipped (not authenticated):",
        e.message
      );
    }
  }

  // ========== RE-BINDING TRIGGER ==========
  let rebindTimer = null;
  function triggerRebind() {
    if (rebindTimer) clearTimeout(rebindTimer);
    rebindTimer = setTimeout(async () => {
      try {
        logger.info("Re-registering functions due to auth change...");
        await registerDynamicFunctions();
      } catch (e) {
        logger.warn("Re-registration failed:", e);
      }
    }, 500);
  }

  // Listen to storage updates from taskpane to auto rebind after refresh/auth
  window.addEventListener("storage", (e) => {
    if (
      e.key === "orf_auth_token" ||
      e.key === "orf_company_id" ||
      e.key === "orf_endpoint_id" ||
      e.key === "orf_endpoints"
    ) {
      logger.info(
        "Detected auth/endpoints update in storage; triggering rebind"
      );
      // Refresh in-memory snapshot
      try {
        const token = window.sessionStorage.getItem("orf_auth_token");
        const companyId = window.sessionStorage.getItem("orf_company_id");
        const endpointId = window.sessionStorage.getItem("orf_endpoint_id");
        const endpoints = window.sessionStorage.getItem("orf_endpoints");
        if (token && companyId && endpointId) {
          sessionStorage.token = token;
          sessionStorage.companyId = companyId;
          sessionStorage.endpointId = endpointId;
          if (endpoints) {
            try {
              const parsed = JSON.parse(endpoints);
              sessionStorage.endpoints.functionList = parsed.functionList;
              sessionStorage.endpoints.functionExecute = parsed.functionExecute;
              sessionStorage.endpoints.addinConfiguration =
                parsed.addinConfiguration;
            } catch {}
          }
          triggerRebind();
        }
      } catch {}
    }
  });

  // Initial Dynamic Registration + Retry Logic
  (async () => {
    try {
      logger.info("Attempting to register dynamic functions...");
      await registerDynamicFunctions();
    } catch {
      logger.info("Dynamic functions will register after authentication");
    }
  })();

  setTimeout(registerDynamicFunctions, 2000);
  setTimeout(registerDynamicFunctions, 5000);
  setTimeout(registerDynamicFunctions, 10000);
} catch (error) {
  logger.error("Failed to register custom functions:", error);
}

logger.info("Custom functions initialization complete");
