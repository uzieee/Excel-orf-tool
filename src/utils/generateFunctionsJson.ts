import type { FunctionMetadata } from "@/types/api.types";

function convertToExcelFunction(func: FunctionMetadata): any {
  const functionId = func.name.replace("ORF.", "").toUpperCase();

  const excelFunction = {
    id: functionId,
    name: func.name,
    description: func.description,
    helpUrl: `https://www.orf-tool.com/help/${functionId.toLowerCase()}`,
    result: {
      type: "any", // Excel will handle the type
      dimensionality: "scalar",
    },
    parameters: (func.parameters || []).map((param) => ({
      name: param.name,
      description: param.description || `Parameter: ${param.name}`,
      type: param.type === "number" ? "number" : "string",
      dimensionality: "scalar",
    })),
    options: {
      sync: func.options?.sync || false,
    },
  };

  return excelFunction;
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

    console.log("Generated functions.json:", content);

  } catch (error) {
    console.error("Failed to save functions.json:", error);
  }
}

