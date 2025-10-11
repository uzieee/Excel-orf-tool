#!/usr/bin/env node

/**
 * Auto-update functions.json script
 * This script can be run to update functions.json from API
 */

const fs = require("fs");
const path = require("path");

// API endpoint for functions
const API_ENDPOINT =
  "https://zpdwekrejwwncdikouve.supabase.co/functions/v1/api-gateway/api/v1/function-list";
const BEARER_TOKEN =
  process.env.BEARER_TOKEN ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJsaWNlbnNlX2lkIjoyNDgsImVuZHBvaW50X2lkIjozOCwiZW5kcG9pbnRfdXVpZCI6IjdkZjc2NjVkLTNjYzAtNDQxMS1iOTUwLTYyNmQwMDQ2OTMyOCIsImNvbXBhbnlfaWQiOiIzYTA3ZjM5Ni03YWY3LTQ5ZTgtYjM5MS01YzQxNGI5YWQ1MjAiLCJpYXQiOjE3NTk5OTU1NzQsImV4cCI6MTc2MDA4MTk3NCwianRpIjoiNjA2NmExNjEtZmMyZC00NzljLWFmNjktMTI5NGM1ZGFjMGMyIn0.3o42UUxOVR0DbdaDvkvej95iLixED7eEtmqioP_87ik";

async function fetchFunctions() {
  try {
    console.log("Fetching functions from API...");

    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${BEARER_TOKEN}`,
      },
      body: JSON.stringify({
        company_id: "3a07f396-7af7-49e8-b391-5c414b9ad520",
        endpoint_id: "7df7665d-3cc0-4411-b950-626d00469328",
        format: "excel-manifest",
      }),
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(`API returned error: ${data.error}`);
    }

    console.log(`Found ${data.data.functions.length} functions`);
    return data.data.functions;
  } catch (error) {
    console.error("Failed to fetch functions:", error.message);
    process.exit(1);
  }
}

function convertToExcelFunction(func) {
  const functionId = func.name.replace("ORF.", "").toUpperCase();

  return {
    id: functionId,
    name: func.name,
    description: func.description,
    version: func.version || "1.0.0",
    status: func.status || "active",
    helpUrl: `https://www.orf-tool.com/help/${functionId.toLowerCase()}`,
    result: {
      type: "any",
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
}

function generateFunctionsJson(functions) {
  const excelFunctions = functions.map(convertToExcelFunction);

  return {
    $schema:
      "https://developer.microsoft.com/json-schemas/office-js/custom-functions.schema.json",
    functions: excelFunctions,
  };
}

async function updateFunctionsJson() {
  try {
    const functions = await fetchFunctions();
    const functionsJson = generateFunctionsJson(functions);

    const outputPath = path.join(
      __dirname,
      "..",
      "src",
      "functions",
      "functions.json"
    );
    fs.writeFileSync(outputPath, JSON.stringify(functionsJson, null, 2));

    console.log("✅ functions.json updated successfully!");
    console.log(`📁 Saved to: ${outputPath}`);
    console.log(`🔧 Functions: ${functions.length}`);
  } catch (error) {
    console.error("❌ Failed to update functions.json:", error.message);
    process.exit(1);
  }
}

// Run the script
updateFunctionsJson();
