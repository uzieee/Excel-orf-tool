#!/usr/bin/env node

/**
 * Simple HTTP endpoint to update functions.json from dashboard
 * This runs alongside webpack dev server
 *
 * Accepts:
 *  - { success: true, data: { functions: [...] } }
 *  - { functions: [...] }
 *  - or just an array (rare)
 *
 * Output format:
 *  - id: API function_id as string
 *  - name: API name (keeps dots, e.g. ORF.SUMOFTHREE)
 *  - parameters include dimensionality: "scalar"
 *  - result includes dimensionality: "scalar"
 *  - helpUrl: taken from API or generated
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3001;
const FUNCTIONS_JSON_PATH = path.join(
  __dirname,
  "../src/functions/functions.json"
);

function sanitizeForHelpUrl(name) {
  // Example: "ORF.SUMOFTHREE" -> "orf_sumofthree"
  return String(name)
    .trim()
    .toLowerCase()
    .replace(/\./g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

function mapApiParameter(param = {}) {
  return {
    name: param.name || "param",
    description: param.description || `Parameter: ${param.name || "param"}`,
    type: param.type === "number" ? "number" : "string",
    dimensionality: param.dimensionality || "scalar",
    optional: !!param.optional,
  };
}

function mapApiFunction(apiFunc = {}) {
  // prefer function_id if present; fallback to sanitized name (string)
  const id =
    apiFunc.function_id !== undefined && apiFunc.function_id !== null
      ? String(apiFunc.function_id)
      : sanitizeForHelpUrl(apiFunc.name || "func");

  const name = apiFunc.name || `FUNC_${id}`;

  // build helpUrl: prefer apiFunc.helpUrl, fallback to orf-tool pattern
  const helpUrl =
    apiFunc.helpUrl ||
    (typeof apiFunc.name === "string"
      ? `https://www.orf-tool.com/help/${sanitizeForHelpUrl(apiFunc.name)}`
      : undefined);

  return {
    id,
    name,
    description: apiFunc.description || `Function: ${apiFunc.name || id}`,
    ...(helpUrl ? { helpUrl } : {}),
    result: {
      type: apiFunc.result?.type || "any",
      dimensionality: apiFunc.result?.dimensionality || "scalar",
    },
    parameters: (apiFunc.parameters || []).map(mapApiParameter),
    options: {
      sync: !!apiFunc.options?.sync,
      cancelable: !!apiFunc.options?.cancelable,
    },
  };
}

function buildFunctionsManifest(functionsArray) {
  return {
    $schema:
      "https://developer.microsoft.com/json-schemas/office-js/custom-functions.schema.json",
    functions: functionsArray.map(mapApiFunction),
  };
}

async function handleUpdate(bodyStr, res) {
  try {
    if (!bodyStr) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: false, error: "Empty body" }));
      return;
    }

    let payload;
    try {
      payload = JSON.parse(bodyStr);
    } catch (err) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: false, error: "Invalid JSON" }));
      return;
    }

    // Normalize to an array of functions
    let functionsArray = null;
    if (Array.isArray(payload)) {
      functionsArray = payload;
    } else if (payload?.data && Array.isArray(payload.data.functions)) {
      functionsArray = payload.data.functions;
    } else if (Array.isArray(payload.functions)) {
      functionsArray = payload.functions;
    } else if (payload?.functions && typeof payload.functions === "object") {
      // in case payload.functions is an object with keys, turn to array
      functionsArray = Object.values(payload.functions);
    } else {
      // nothing recognizable
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          success: false,
          error:
            "Payload must contain functions list: e.g. { data: { functions: [...] } } or { functions: [...] }",
        })
      );
      return;
    }

    // Convert/normalize functions into Excel manifest format
    const manifest = buildFunctionsManifest(functionsArray);

    // Ensure directory exists
    const dir = path.dirname(FUNCTIONS_JSON_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(
      FUNCTIONS_JSON_PATH,
      JSON.stringify(manifest, null, 2),
      "utf8"
    );

    console.log(
      `✅ Updated functions.json with ${manifest.functions.length} functions`
    );

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        success: true,
        message: `Updated ${manifest.functions.length} functions`,
        path: FUNCTIONS_JSON_PATH,
      })
    );
  } catch (error) {
    console.error("❌ Error updating functions.json:", error);
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: false, error: error.message }));
  }
}

const server = http.createServer((req, res) => {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  if (req.method === "POST" && req.url === "/update-functions") {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk.toString();
    });

    req.on("end", () => {
      handleUpdate(body, res);
    });

    req.on("error", (err) => {
      console.error("Request error:", err);
      res.writeHead(500);
      res.end("Server Error");
    });
  } else {
    res.writeHead(404);
    res.end("Not Found");
  }
});

server.listen(PORT, () => {
  console.log(`🚀 Functions update API running on http://localhost:${PORT}`);
  console.log(`📝 Endpoint: POST http://localhost:${PORT}/update-functions`);
});
