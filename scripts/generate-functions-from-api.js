#!/usr/bin/env node

/**
 * Auto-generate functions.json from API
 * Run this during build to get latest functions
 */

const fs = require("fs");
const path = require("path");
require("dotenv").config();

const API_ROOT_URL =
  process.env.VITE_API_ROOT_URL ||
  "https://zpdwekrejwwncdikouve.supabase.co/functions/v1";
const COMPANY_ID = process.env.VITE_BUILD_COMPANY_ID || "demo-company";
const LICENSE_KEY = process.env.VITE_BUILD_LICENSE_KEY || "demo-license";

// Static functions that are always included (minimal set for add-in health)
const STATIC_FUNCTIONS = [
  {
    description: "Returns ORF Tool health status",
    id: "HEALTH",
    name: "ORF.HEALTH",
    parameters: [],
    result: { type: "string" },
  },
];

function sanitizeFunctionName(name) {
  // Remove dots and special characters for the ID
  let sanitized = name
    .toUpperCase()
    .replace(/\./g, "_")
    .replace(/[^A-Z0-9_]/g, "");

  return sanitized;
}

function formatExcelFunctionName(name) {
  // Use API name as-is, just replace dots with underscores
  // ORF.SUMOFTHREE → ORF_SUMOFTHREE
  // AHSAN.TEST2 → AHSAN_TEST2
  const sanitized = sanitizeFunctionName(name);
  return sanitized;
}

function convertApiFunction(apiFunc) {
  // Excel requires: STRING id, NO dots, NO numbers as ID
  // Use function NAME (not function_id) for Excel registration
  const functionId = formatExcelFunctionName(apiFunc.name); // "ORF.SUMOFTHREE" → "ORF_SUMOFTHREE"
  const excelName = functionId; // Same for both

  return {
    id: functionId,
    name: excelName,
    description: apiFunc.description || `Function: ${apiFunc.name}`,
    parameters: (apiFunc.parameters || []).map((param) => ({
      name: param.name,
      description: param.description || `Parameter: ${param.name}`,
      type: param.type === "number" ? "number" : "string",
      optional: param.optional || false,
    })),
    result: {
      type: apiFunc.result?.type || "any",
    },
    options: {
      sync: apiFunc.options?.sync || false,
      cancelable: apiFunc.options?.cancelable || false,
    },
  };
}

async function fetchFunctionsFromAPI() {
  console.log("🔄 Fetching functions from API...");
  console.log(`   Company ID: ${COMPANY_ID}`);
  console.log(`   License Key: ${LICENSE_KEY.substring(0, 10)}...`);
  console.log(`   API URL: ${API_ROOT_URL}/auth-endpoint`);

  try {
    // Step 1: Authenticate
    const authPayload = {
      license_code: LICENSE_KEY,
      company_id: COMPANY_ID,
    };
    console.log(`   Auth payload:`, JSON.stringify(authPayload, null, 2));

    const authResponse = await fetch(`${API_ROOT_URL}/auth-endpoint`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(authPayload),
    });

    if (!authResponse.ok) {
      const errorText = await authResponse.text();
      console.log(`   Error response:`, errorText);
      throw new Error(`Auth failed: ${authResponse.status}`);
    }

    const authData = await authResponse.json();

    if (!authData.success) {
      throw new Error("Authentication failed");
    }

    const token = authData.data.session_info.bearer_token;
    const endpointId = authData.data.session_info.endpoint_id;
    const functionListEndpoint =
      authData.data.endpoint_info?.["function-list"] ||
      "/api-gateway/api/v1/function-list";

    console.log(`✅ Authenticated successfully`);

    // Step 2: Fetch function list
    const functionsResponse = await fetch(
      `${API_ROOT_URL}${functionListEndpoint}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          company_id: COMPANY_ID,
          endpoint_id: endpointId,
          format: "excel-manifest",
        }),
      }
    );

    if (!functionsResponse.ok) {
      throw new Error(
        `Function list fetch failed: ${functionsResponse.status}`
      );
    }

    const functionsData = await functionsResponse.json();
    console.log("THe functiion data===>", functionsData);
    if (!functionsData.success || !functionsData.data?.functions) {
      throw new Error("Invalid function list response");
    }

    console.log(
      `✅ Fetched ${functionsData.data.functions.length} functions from API`
    );

    return functionsData.data.functions;
  } catch (error) {
    console.warn(`⚠️  Could not fetch from API: ${error.message}`);
    console.warn("📝 Using static functions only");
    return [];
  }
}

async function generateFunctionsJson() {
  console.log("🚀 Generating functions.json...\n");

  // Fetch functions from API (or use empty array if it fails)
  const apiFunctions = await fetchFunctionsFromAPI();

  // Convert API functions to Excel format
  const dynamicFunctions = apiFunctions.map(convertApiFunction);

  // Combine static + dynamic
  const allFunctions = [...STATIC_FUNCTIONS, ...dynamicFunctions];

  const functionsJson = {
    $schema:
      "https://developer.microsoft.com/json-schemas/office-js/custom-functions.schema.json",
    functions: allFunctions,
  };

  // Write to src/functions/functions.json
  const outputPath = path.join(__dirname, "../src/functions/functions.json");
  fs.writeFileSync(outputPath, JSON.stringify(functionsJson, null, 2));

  console.log(
    `\n✅ Generated functions.json with ${allFunctions.length} functions`
  );
  console.log(`   - Static: ${STATIC_FUNCTIONS.length}`);
  console.log(`   - Dynamic: ${dynamicFunctions.length}`);
  console.log(`   - Output: ${outputPath}\n`);

  return allFunctions;
}

// Run if executed directly
if (require.main === module) {
  generateFunctionsJson()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Error:", error);
      process.exit(1);
    });
}

module.exports = { generateFunctionsJson };
