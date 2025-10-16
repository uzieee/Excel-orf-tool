#!/usr/bin/env node

/**
 * Ensures functions.json exists with at least the health check function
 * Runs before webpack to prevent build errors
 */

const fs = require("fs");
const path = require("path");

const FUNCTIONS_JSON_PATH = path.join(
  __dirname,
  "../src/functions/functions.json"
);

const MINIMAL_FUNCTIONS_JSON = {
  $schema:
    "https://developer.microsoft.com/json-schemas/office-js/custom-functions.schema.json",
  functions: [
    {
      description: "Returns ORF Tool health status",
      id: "HEALTH",
      name: "HEALTH",
      parameters: [],
      result: {
        type: "string",
      },
    },
  ],
};

// Check if functions.json exists
if (!fs.existsSync(FUNCTIONS_JSON_PATH)) {
  console.log("⚠️  functions.json not found - creating minimal version");
  fs.writeFileSync(
    FUNCTIONS_JSON_PATH,
    JSON.stringify(MINIMAL_FUNCTIONS_JSON, null, 2)
  );
  console.log("✅ Created functions.json with health check function");
} else {
  // Validate existing file
  try {
    const content = fs.readFileSync(FUNCTIONS_JSON_PATH, "utf8");
    const data = JSON.parse(content);

    if (!data.functions || data.functions.length === 0) {
      console.log("⚠️  functions.json is empty - adding health check function");
      fs.writeFileSync(
        FUNCTIONS_JSON_PATH,
        JSON.stringify(MINIMAL_FUNCTIONS_JSON, null, 2)
      );
      console.log("✅ Updated functions.json with health check function");
    } else {
      console.log(
        `✅ functions.json exists with ${data.functions.length} function(s)`
      );
    }
  } catch (error) {
    console.error("❌ functions.json is corrupted - recreating");
    fs.writeFileSync(
      FUNCTIONS_JSON_PATH,
      JSON.stringify(MINIMAL_FUNCTIONS_JSON, null, 2)
    );
    console.log("✅ Recreated functions.json");
  }
}


