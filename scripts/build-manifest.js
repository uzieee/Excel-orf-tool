#!/usr/bin/env node

/**
 * Build script to generate manifest.xml with environment-specific URLs
 */

const fs = require("fs");
const path = require("path");

// Load environment variables
require("dotenv").config();

const SERVER_URL =
  process.env.VITE_SERVER_URL || "https://YOUR-SERVER-URL:3000";

console.log(`🔧 Building manifest.xml with server URL: ${SERVER_URL}`);

// Read template manifest
const manifestPath = path.join(__dirname, "..", "manifest.xml");
const distManifestPath = path.join(__dirname, "..", "dist", "manifest.xml");
let manifestContent = fs.readFileSync(manifestPath, "utf8");

// Replace placeholders with actual server URL
manifestContent = manifestContent.replace(
  /https:\/\/YOUR-SERVER-URL:3000/g,
  SERVER_URL
);

// Create dist directory if it doesn't exist
const distDir = path.join(__dirname, "..", "dist");
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Write updated manifest to dist (for deployment)
fs.writeFileSync(distManifestPath, manifestContent);

console.log("✅ manifest.xml updated successfully");
console.log(`📁 Updated: dist/manifest.xml with ${SERVER_URL}`);
console.log("📁 Ready for deployment");
