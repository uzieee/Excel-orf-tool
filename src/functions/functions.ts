declare namespace CustomFunctions {
  interface StreamingInvocation<T> {
    setResult(value: T | string): void;
    setResult(error: Error): void;
  }

  function associate(id: string, func: (...args: any[]) => any): void;
}

const logger = {
  info: (message: string, ...args: any[]) =>
    console.log(`[ORF INFO] ${message}`, ...args),
  error: (message: string, ...args: any[]) =>
    console.error(`[ORF ERROR] ${message}`, ...args),
};

const API_BASE_URL = "https://zpdwekrejwwncdikouve.supabase.co/functions/v1";

let authToken: string | null = null;
let companyId: string | null = null;
let endpointId: string | null = null;

const executionQueue: Array<{
  functionId: number;
  parameters: Record<string, any>;
  resolve: (value: any) => void;
  reject: (error: any) => void;
}> = [];

let queueTimer: any = null;

Office.onReady(async () => {
  logger.info("Office.js ready - initializing ORF Tool");

  try {

    registerStaticFunctions();

    await loadAuthAndRegisterDynamicFunctions();

    logger.info("Custom functions initialized successfully");
  } catch (error) {
    logger.error("Failed to initialize custom functions", error);
  }
});

function registerStaticFunctions() {
  logger.info("Registering static test functions");

  CustomFunctions.associate(
    "SUMOFTHREE",
    function (num1: number, num2: number, num3: number): number {
      logger.info(`SUMOFTHREE called: ${num1} + ${num2} + ${num3}`);
      return num1 + num2 + num3;
    }
  );

  CustomFunctions.associate("TESTYEAR", function (year: number): number {
    logger.info(`TESTYEAR called: ${year}`);
    return year * 2;
  });

  CustomFunctions.associate("HEALTH", function (): string {
    logger.info("HEALTH called");
    return "ORF Tool is working!";
  });

  CustomFunctions.associate("LICENSESTATUS", function (): string {
    logger.info("LICENSESTATUS called");
    if (authToken) {
      return "Licensed - Authenticated";
    }
    return "Not authenticated";
  });

  logger.info("Static functions registered");
}

async function loadAuthAndRegisterDynamicFunctions() {
  try {

    const storedAuth = localStorage.getItem("orf_auth_token");
    const storedCompanyId = localStorage.getItem("orf_company_id");
    const storedEndpointId = localStorage.getItem("orf_endpoint_id");

    if (storedAuth && storedCompanyId && storedEndpointId) {
      authToken = storedAuth;
      companyId = storedCompanyId;
      endpointId = storedEndpointId;

      logger.info("Auth loaded from storage, fetching dynamic functions");
      await registerDynamicFunctions();
    } else {
      logger.info("No stored auth found, only static functions available");
    }
  } catch (error) {
    logger.error("Failed to load dynamic functions", error);
  }
}

async function registerDynamicFunctions() {
  try {
    logger.info("Fetching function list from API");

    const response = await fetch(
      `${API_BASE_URL}/api-gateway/api/v1/function-list`,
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
      throw new Error(`API returned ${response.status}`);
    }

    const data = await response.json();

    if (!data.success || !data.data || !data.data.functions) {
      logger.error("Invalid API response", data);
      return;
    }

    const functions = data.data.functions;
    logger.info(`Registering ${functions.length} dynamic functions`);

    functions.forEach((func: any) => {
      try {
        const functionId = func.id;
        const functionName = func.name.toUpperCase().replace(/[^A-Z0-9]/g, "");

        CustomFunctions.associate(
          functionName,
          async function (...args: any[]) {
            logger.info(`Dynamic function ${functionName} called with:`, args);
            return await executeFunction(functionId, func.parameters, args);
          }
        );

        logger.info(`Registered dynamic function: ${functionName}`);
      } catch (error) {
        logger.error(`Failed to register function ${func.name}`, error);
      }
    });

    logger.info("All dynamic functions registered");
  } catch (error) {
    logger.error("Failed to fetch dynamic functions", error);
  }
}

async function executeFunction(
  functionId: number,
  parameterDefs: any[],
  args: any[]
): Promise<any> {

  const parameters: Record<string, any> = {};
  if (parameterDefs && parameterDefs.length > 0) {
    parameterDefs.forEach((param: any, index: number) => {
      if (args[index] !== undefined) {
        parameters[param.name] = args[index];
      }
    });
  }

  return new Promise((resolve, reject) => {
    executionQueue.push({
      functionId,
      parameters,
      resolve,
      reject,
    });

    if (queueTimer) {
      clearTimeout(queueTimer);
    }

    queueTimer = setTimeout(() => {
      processExecutionQueue();
    }, 100); // 100ms batching window
  });
}

async function processExecutionQueue() {
  if (executionQueue.length === 0) return;

  const batch = executionQueue.splice(0, executionQueue.length);
  logger.info(`Processing ${batch.length} queued function calls`);

  try {
    if (!authToken || !companyId || !endpointId) {
      throw new Error("Not authenticated");
    }

    if (batch.length === 1) {
      const item = batch[0];
      const response = await fetch(
        `${API_BASE_URL}/api-gateway/api/v1/function-execute`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            company_id: companyId,
            endpoint_id: endpointId,
            function_id: item.functionId,
            data: { parameters: item.parameters },
            timestamp: new Date().toISOString(),
          }),
        }
      );

      const data = await response.json();

      if (data.success && data.data && data.data.result !== undefined) {
        item.resolve(data.data.result);
      } else {
        item.reject(new Error(data.message || "Function execution failed"));
      }
    } else {

      const executions = batch.map((item) => ({
        function_id: item.functionId,
        data: { parameters: item.parameters },
      }));

      const response = await fetch(
        `${API_BASE_URL}/api-gateway/api/v1/function-execute-bulk`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            company_id: companyId,
            endpoint_id: endpointId,
            executions,
            timestamp: new Date().toISOString(),
          }),
        }
      );

      const data = await response.json();

      if (data.success && data.data && data.data.results) {
        data.data.results.forEach((result: any, index: number) => {
          if (result.success && result.result !== undefined) {
            batch[index].resolve(result.result);
          } else {
            batch[index].reject(new Error(result.error || "Execution failed"));
          }
        });
      } else {
        batch.forEach((item) =>
          item.reject(new Error("Bulk execution failed"))
        );
      }
    }
  } catch (error) {
    logger.error("Queue processing failed", error);
    batch.forEach((item) => item.reject(error));
  }
}

window.addEventListener("storage", (e) => {
  if (e.key === "orf_auth_token" && e.newValue) {
    logger.info("Auth updated, reloading dynamic functions");
    loadAuthAndRegisterDynamicFunctions();
  }
});

logger.info("Custom functions script loaded");
