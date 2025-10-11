# 🚀 ORF Tool - Client Setup Guide

## For Clients/Users who receive this code

---

## 📋 **Quick Start (5 Minutes)**

### **Step 1: Get the Code**

```bash
# Extract the ZIP or clone the repository
cd orf-tool-excel-addin
```

### **Step 2: Setup Environment**

```bash
# Copy the example configuration
npm run setup

# This creates .env file from .env.example
```

### **Step 3: Configure Your Server URL**

Open `.env` file in any text editor and change this line:

```bash
# Change from:
VITE_SERVER_URL=https://YOUR-SERVER-URL:3000

# To YOUR server URL:
VITE_SERVER_URL=https://your-domain.com
# OR if using port:
VITE_SERVER_URL=https://your-domain.com:3000
```

**Examples:**

- Local testing: `VITE_SERVER_URL=https://192.168.1.100:3000`
- Production: `VITE_SERVER_URL=https://excel-addin.mycompany.com`

### **Step 4: Install Dependencies**

```bash
npm install
```

### **Step 5: Build**

```bash
npm run build
```

### **Step 6: Deploy**

Upload the `dist/` folder to your web server.

**Important:** Your server must support HTTPS!

### **Step 7: Use in Excel**

1. Open Excel Online (https://office.com)
2. Go to: **Insert** → **Add-ins** → **My Add-ins**
3. Click **Upload My Add-in**
4. Select: `dist/manifest.xml`
5. Done! ✅

---

## 🌐 **Deployment Scenarios**

### **Scenario 1: Company Web Server**

You have a company web server at `https://company-server.com`

```bash
# 1. Edit .env
VITE_SERVER_URL=https://company-server.com

# 2. Build
npm run build

# 3. Upload dist/ folder to:
https://company-server.com/excel-addin/

# 4. Your add-in is ready!
# Upload dist/manifest.xml to Excel Online
```

---

### **Scenario 2: Azure Web App**

You're deploying to Azure

```bash
# 1. Edit .env
VITE_SERVER_URL=https://your-app.azurewebsites.net

# 2. Build
npm run build

# 3. Deploy dist/ folder via:
# - Azure DevOps
# - GitHub Actions
# - FTP upload
# - VS Code Azure extension
```

---

### **Scenario 3: AWS S3 + CloudFront**

Static hosting on AWS

```bash
# 1. Edit .env
VITE_SERVER_URL=https://d1234567.cloudfront.net

# 2. Build
npm run build

# 3. Upload dist/ to S3 bucket
# 4. CloudFront serves your add-in
```

---

### **Scenario 4: GitHub Pages**

Free hosting with GitHub Pages

```bash
# 1. Edit .env
VITE_SERVER_URL=https://yourusername.github.io/orf-tool

# 2. Build
npm run build

# 3. Push dist/ to gh-pages branch
# 4. Enable GitHub Pages in repo settings
```

---

### **Scenario 5: Local Network**

For company internal network only

```bash
# 1. Find your server IP
# Windows: ipconfig
# Linux/Mac: ifconfig or ip addr

# 2. Edit .env
VITE_SERVER_URL=https://192.168.1.100:3000

# 3. Build
npm run build

# 4. Run local server:
npm run dev

# OR deploy to company intranet server
```

---

## 🔒 **Server Requirements**

Your web server MUST have:

### **1. HTTPS (Required)**

- Excel Online requires HTTPS
- Use Let's Encrypt for free SSL certificates
- Or your company's SSL certificate

### **2. CORS Headers (Required)**

```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
```

### **3. Static File Serving**

- Apache, Nginx, IIS, or any static file server
- CDN like CloudFront, Cloudflare, etc.

---

## 📝 **Configuration File (.env)**

### **What You MUST Change:**

```bash
# CHANGE THIS to your server URL:
VITE_SERVER_URL=https://your-domain.com
```

### **What You CAN Change (optional):**

```bash
# Default language (en, nl, de, fr)
VITE_DEFAULT_LANGUAGE=en

# Enable/disable logging
VITE_LOGGING_ENABLED=true
VITE_LOGGING_LEVEL=info

# For development/debugging
VITE_DEV_MODE=false
VITE_DEBUG_MODE=false
```

### **What You SHOULD NOT Change:**

```bash
# API endpoints (unless API changes)
VITE_API_ROOT_URL=https://zpdwekrejwwncdikouve.supabase.co/functions/v1
VITE_AUTH_ENDPOINT=/auth-endpoint
# ... etc
```

---

## 🛠️ **Commands Reference**

| Command         | What It Does              |
| --------------- | ------------------------- |
| `npm run setup` | Copy .env.example to .env |
| `npm install`   | Install dependencies      |
| `npm run build` | Build for production      |
| `npm run dev`   | Start development server  |
| `npm run lint`  | Check code quality        |

---

## 📁 **What to Deploy**

### **Upload to your server:**

```
dist/
├── taskpane.html       ← Main app page
├── taskpane.js         ← App bundle
├── functions.html      ← Custom functions page
├── functions.js        ← Custom functions code
├── functions.json      ← Function metadata
├── manifest.xml        ← Add-in manifest (for Excel)
└── assets/             ← Icons and images
```

### **Do NOT upload:**

- `src/` folder
- `node_modules/` folder
- `.env` file (contains your config)
- `package.json`, `webpack.config.js`, etc.

---

## ✅ **Verification Steps**

### **1. Check Build Output**

```bash
npm run build

# Should see:
# ✅ manifest.xml updated successfully
# ✅ webpack compiled successfully
```

### **2. Verify manifest.xml**

```bash
# Check your server URL is in the manifest:
cat dist/manifest.xml | grep "your-domain.com"

# Should show your server URL in multiple places
```

### **3. Test Files Locally**

```bash
# Check files exist:
ls -lh dist/

# Should see:
# manifest.xml, taskpane.html, taskpane.js, functions.*, assets/
```

### **4. Test on Server**

After uploading to your server:

```bash
# Test these URLs in browser (replace with your domain):
https://your-domain.com/taskpane.html       ← Should load
https://your-domain.com/functions.html      ← Should load
https://your-domain.com/functions.json      ← Should show JSON
https://your-domain.com/manifest.xml        ← Should download
```

---

## 🐛 **Troubleshooting**

### **Problem: "npm: command not found"**

**Solution:** Install Node.js first

```bash
# Download from: https://nodejs.org/
# Version 16.x or higher
```

---

### **Problem: Build fails with "ENOENT: no such file"**

**Solution:** Make sure you ran `npm run setup`

```bash
npm run setup
npm install
npm run build
```

---

### **Problem: manifest.xml has "YOUR-SERVER-URL"**

**Solution:** You forgot to edit .env file

```bash
# 1. Edit .env
nano .env  # or any editor

# 2. Change VITE_SERVER_URL=https://YOUR-SERVER-URL:3000
#    to your actual server URL

# 3. Rebuild
npm run build
```

---

### **Problem: Add-in doesn't load in Excel Online**

**Solutions:**

1. **Check HTTPS:** Server must use HTTPS
2. **Check URL:** Make sure server URL matches .env
3. **Check Files:** Verify all files uploaded to server
4. **Check CORS:** Server must allow Excel domains

---

### **Problem: Functions not working**

**Solutions:**

1. **Check License:** Enter valid license key in add-in
2. **Check API:** Verify API is accessible
3. **Check Console:** Open DevTools (F12) and check for errors

---

## 📞 **Support**

### **Need Help?**

1. **Check logs:** Open DevTools (F12) in Excel Online
2. **Check manifest:** Verify URLs in `dist/manifest.xml`
3. **Check server:** Test URLs in browser
4. **Check .env:** Verify configuration

### **Common Issues:**

- **HTTPS required:** Excel Online needs HTTPS
- **CORS errors:** Server needs CORS headers
- **Wrong URLs:** Check .env configuration
- **Files missing:** Verify entire dist/ folder uploaded

---

## 🎯 **Quick Reference Card**

```bash
# === SETUP (One time) ===
npm run setup              # Create .env
nano .env                  # Edit VITE_SERVER_URL
npm install                # Install dependencies

# === BUILD ===
npm run build              # Build for production

# === DEPLOY ===
# Upload dist/ folder to your web server

# === USE IN EXCEL ===
# 1. Excel Online → Insert → Add-ins → My Add-ins
# 2. Upload My Add-in
# 3. Select: dist/manifest.xml
# 4. Done!

# === VERIFY ===
cat dist/manifest.xml | grep "your-domain"
ls -lh dist/
```

---

## 🎉 **You're All Set!**

Your ORF Tool Excel Add-in is now ready to use!

1. ✅ Configured for your server
2. ✅ Built and ready to deploy
3. ✅ Upload to Excel Online
4. ✅ Start using custom functions!

---

**For detailed technical documentation, see:**

- `README.md` - Full project documentation
- `DEPLOYMENT_GUIDE.md` - Deployment details
- `MANIFEST_GENERATION.md` - Manifest generation guide

