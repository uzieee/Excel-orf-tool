# 🚀 ORF Tool - Deployment Guide

## 📋 **For Deployment to Other Servers**

### **1. Environment Configuration**

The project now uses environment variables for configuration. Much easier to manage!

#### **A. Setup Environment File**

```bash
# Copy the example environment file
npm run setup

# Or manually copy
cp .env.example .env
```

#### **B. Update `.env` File**

Edit the `.env` file with your server details:

```bash
# Server Configuration
VITE_API_ROOT_URL=https://zpdwekrejwwncdikouve.supabase.co/functions/v1
VITE_SERVER_URL=https://your-domain.com

# All other settings can remain as-is
```

#### **C. Build Process**

The build process automatically creates `dist/manifest.xml` with your server URL:

**Important:**

- `manifest.xml` (source) - Contains placeholders (`YOUR-SERVER-URL`) - safe to commit
- `dist/manifest.xml` (built) - Contains actual server URL from `.env` - used for deployment

```xml
<!-- Icons -->
<IconUrl DefaultValue="https://your-domain.com/assets/icon-32.png"/>
<HighResolutionIconUrl DefaultValue="https://your-domain.com/assets/icon-64.png"/>

<!-- Trusted Domains -->
<AppDomains>
  <AppDomain>https://zpdwekrejwwncdikouve.supabase.co</AppDomain>
  <AppDomain>https://your-domain.com</AppDomain>
</AppDomains>

<!-- Default Settings -->
<DefaultSettings>
  <SourceLocation DefaultValue="https://your-domain.com/taskpane.html"/>
</DefaultSettings>

<!-- Resources -->
<bt:Url id="Taskpane.Url" DefaultValue="https://your-domain.com/taskpane.html"/>
<bt:Url id="Functions.Script.Url" DefaultValue="https://your-domain.com/functions.js"/>
<bt:Url id="Functions.Page.Url" DefaultValue="https://your-domain.com/functions.html"/>
<bt:Url id="Functions.Metadata.Url" DefaultValue="https://your-domain.com/functions.json"/>
```

### **2. Build and Deploy**

```bash
# 1. Setup environment
npm run setup

# 2. Edit .env file with your server URL
# VITE_SERVER_URL=https://your-domain.com

# 3. Install dependencies
npm install

# 4. Build for production (automatically updates manifest.xml)
npm run build

# 5. Deploy the 'dist' folder to your web server
# Make sure your server supports HTTPS (required for Excel Online)
```

### **3. Server Requirements**

- ✅ **HTTPS Required** - Excel Online requires HTTPS
- ✅ **CORS Headers** - Allow Excel domains to access your server
- ✅ **Static File Serving** - Serve files from `dist/` folder
- ✅ **Port 3000** (or update URLs if using different port)

### **4. Example Server Configurations**

#### **Apache (.htaccess)**

```apache
# Enable HTTPS redirect
RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# CORS headers for Excel
Header always set Access-Control-Allow-Origin "*"
Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS"
Header always set Access-Control-Allow-Headers "Content-Type, Authorization"
```

#### **Nginx**

```nginx
server {
    listen 443 ssl;
    server_name your-domain.com;

    # SSL configuration
    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;

    # CORS headers
    add_header Access-Control-Allow-Origin "*";
    add_header Access-Control-Allow-Methods "GET, POST, OPTIONS";
    add_header Access-Control-Allow-Headers "Content-Type, Authorization";

    # Serve static files
    location / {
        root /path/to/dist;
        try_files $uri $uri/ /index.html;
    }
}
```

### **5. Testing Deployment**

1. **Upload manifest.xml** to Excel Online
2. **Test authentication** with valid credentials
3. **Test functions** in Excel cells:
   ```excel
   =ORF.SUMOFTHREE(1,2,3)
   =ORF.TESTYEAR(2025)
   ```

### **6. Common Issues**

#### **❌ CORS Errors**

- Ensure CORS headers are set correctly
- Check that Excel domains are allowed

#### **❌ HTTPS Required**

- Excel Online requires HTTPS
- Use valid SSL certificate

#### **❌ File Not Found**

- Check that all files are deployed correctly
- Verify file paths in manifest.xml

#### **❌ Authentication Fails**

- Verify API endpoints are accessible
- Check network connectivity

### **7. Development vs Production**

| Environment     | URL Example                       | Notes               |
| --------------- | --------------------------------- | ------------------- |
| **Development** | `https://192.168.100.41:3000`     | Local development   |
| **Production**  | `https://your-domain.com`         | Live deployment     |
| **Staging**     | `https://staging.your-domain.com` | Testing environment |

---

## 🔧 **Quick Setup Commands**

```bash
# 1. Clone/download project
git clone <repository-url>
cd orf-tool-excel-addin

# 2. Setup environment configuration
npm run setup

# 3. Edit .env file with your server URL
# VITE_SERVER_URL=https://your-domain.com

# 4. Install dependencies
npm install

# 5. Build for production (auto-updates manifest.xml)
npm run build

# 6. Deploy dist/ folder to your server
# 7. Test with Excel Online
```

---

## 📞 **Support**

If you encounter issues during deployment:

1. Check browser console for errors
2. Verify all URLs are correct
3. Ensure HTTPS is working
4. Test API endpoints directly

**Ready to deploy! 🚀**
