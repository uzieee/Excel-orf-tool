import type { FunctionMetadata } from "@/types/api.types";
import FunctionService from "@/services/functionService";

function sanitizeFunctionName(name: string): string {
  return name
    .toUpperCase()
    .replace(/\./g, "_")
    .replace(/[^A-Z0-9_]/g, "");
}

function convertToExcelFunction(func: FunctionMetadata): any {
  // Convert API name to Excel-compatible ID
  // Replace dots with underscores, remove special chars
  // "ORF.SUMOFTHREE" → "ORF_SUMOFTHREE"
  const functionId = sanitizeFunctionName(func.name);

  return {
    id: functionId,
    name: functionId,
    description: func.description || `Function: ${func.name}`,
    helpUrl: `https://www.orf-tool.com/help/${functionId.toLowerCase()}`,
    result: {
      type: func.result?.type || "any",
      dimensionality: "scalar",
    },
    parameters: (func.parameters || []).map((param) => ({
      name: param.name,
      description: param.description || `Parameter: ${param.name}`,
      type: param.type === "number" ? "number" : "string",
      dimensionality: "scalar",
      optional: param.optional || false,
    })),
    options: {
      sync: func.options?.sync || false,
      cancelable: func.options?.cancelable || false,
    },
  };
}

export function generateFunctionsJson(functions: FunctionMetadata[]): string {
  const excelFunctions = functions.map(convertToExcelFunction);

  const functionsJson = {
    $schema:
      "https://developer.microsoft.com/json-schemas/office-js/custom-functions.schema.json",
    functions: excelFunctions,
  };

  return JSON.stringify(functionsJson, null, 2);
}

export async function saveFunctionsJson(
  functions: FunctionMetadata[]
): Promise<void> {
  try {
    const content = generateFunctionsJson(functions);
    console.log("🧩 Generated functions.json:\n", content);
  } catch (error) {
    console.error("Failed to save functions.json:", error);
  }
}

/**
 * ✅ Dynamically register Excel functions at runtime
 */
export async function registerDynamicExcelFunctions(
  functions: FunctionMetadata[]
): Promise<void> {
  if (!Office || !Office.context) {
    console.warn("Office.js not ready — skipping Excel registration");
    return;
  }

  console.log("🪄 Registering dynamic Excel functions...");

  functions.forEach((func) => {
    const excelName = sanitizeFunctionName(func.name);

    CustomFunctions.associate(excelName, async (...args) => {
      try {
        const params: Record<string, any> = {};
        (func.parameters || []).forEach((p, i) => {
          params[p.name] = args[i];
        });

        const result = await FunctionService.executeFunction(func.name, params);
        return result;
      } catch (e: any) {
        console.error(`❌ Error executing ${func.name}:`, e);
        return `#ERROR: ${e.message}`;
      }
    });

    console.log(`✅ Registered Excel function: ${excelName}`);
  });

  console.log("✅ All dynamic functions are registered successfully.");
}
