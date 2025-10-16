#!/usr/bin/env node

/**
 * Auto-update functions.json script
 * Fetches function definitions from Supabase API and updates local Excel manifest
 */

const fs = require("fs");
const path = require("path");
const readline = require("readline");

// === CONFIGURATION ===
const API_ENDPOINT =
  "https://zpdwekrejwwncdikouve.supabase.co/functions/v1/api-gateway/api/v1/function-list";

const BEARER_TOKEN =
  process.env.BEARER_TOKEN ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJsaWNlbnNlX2lkIjoyNDgsImVuZHBvaW50X2lkIjozOCwiZW5kcG9pbnRfdXVpZCI6IjdkZjc2NjVkLTNjYzAtNDQxMS1iOTUwLTYyNmQwMDQ2OTMyOCIsImNvbXBhbnlfaWQiOiIzYTA3ZjM5Ni03YWY3LTQ5ZTgtYjM5MS01YzQxNGI5YWQ1MjAiLCJpYXQiOjE3NTk5OTU3NjAsImV4cCI6MTc2MDA4MjE2MCwianRpIjoiZTg0YTIyZjEtYjlkNC00ZTQxLWE3NWMtNmMwMjlhOWZhYWJmIn0.J1pMMY3OGVJ0lXgVYcKu7u2s_cZKzyWObAa1YXvjExQ";

const OUTPUT_PATH = path.join(
  __dirname,
  "..",
  "src",
  "functions",
  "functions.json"
);

// === Utility: Prompt User for Missing Values ===
function askQuestion(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) =>
    rl.question(query, (ans) => {
      rl.close();
      resolve(ans.trim());
    })
  );
}

// === Fetch Functions from API ===
async function fetchFunctions(company_id, endpoint_id) {
  console.log(
    `📡 Fetching function list from API for company_id=${company_id}, endpoint_id=${endpoint_id}`
  );

  const response = await fetch(API_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${BEARER_TOKEN}`,
    },
    body: JSON.stringify({
      company_id,
      endpoint_id,
      format: "excel-manifest",
    }),
  });

  if (!response.ok) {
    throw new Error(`API request failed (${response.status})`);
  }

  const json = await response.json();

  if (!json.success || !json.data?.functions) {
    throw new Error("Invalid API response format");
  }

  console.log(`✅ Received ${json.data.functions.length} functions`);
  return json.data.functions;
}

// === Convert API Function to Excel Manifest Format ===
function convertToExcelFunction(apiFunc) {
  const id = apiFunc.function_id.toString(); // ID from API
  const name = apiFunc.name; // Keep original API name (e.g., ORF.SUMOFTHREE)
  const helpUrl = `https://www.orf-tool.com/help/${name
    .replace(/\./g, "_")
    .toLowerCase()}`;

  return {
    id,
    name,
    description: apiFunc.description || "",
    helpUrl,
    result: {
      type: apiFunc.result?.type || "any",
      dimensionality: "scalar",
    },
    parameters: (apiFunc.parameters || []).map((param) => ({
      name: param.name,
      description: param.description || `Parameter: ${param.name}`,
      type: param.type === "number" ? "number" : "string",
      dimensionality: "scalar",
      optional: param.optional || false,
    })),
    options: {
      sync: apiFunc.options?.sync || false,
      cancelable: apiFunc.options?.cancelable || false,
    },
  };
}

// === Generate Excel Manifest ===
function generateFunctionsJson(functions) {
  return {
    $schema:
      "https://developer.microsoft.com/json-schemas/office-js/custom-functions.schema.json",
    functions: functions.map(convertToExcelFunction),
  };
}

// === Main ===
async function updateFunctionsJson() {
  try {
    // Take company_id and endpoint_id from CLI args, env vars, or ask interactively
    let company_id =
      process.argv[2] ||
      process.env.COMPANY_ID ||
      (await askQuestion("Enter company_id: "));
    let endpoint_id =
      process.argv[3] ||
      process.env.ENDPOINT_ID ||
      (await askQuestion("Enter endpoint_id: "));

    const apiFunctions = await fetchFunctions(company_id, endpoint_id);
    const manifest = generateFunctionsJson(apiFunctions);

    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(manifest, null, 2), "utf8");

    console.log("🎉 functions.json updated successfully!");
    console.log(`📁 File saved at: ${OUTPUT_PATH}`);
  } catch (err) {
    console.error("❌ Error updating functions.json:", err.message);
    process.exit(1);
  }
}

updateFunctionsJson();
