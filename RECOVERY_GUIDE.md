# Recovery Guide - functions.json

## What if functions.json gets deleted?

### Automatic Recovery ✅

The system has **automatic recovery** built-in:

#### 1. **On Every Build/Dev Start:**

```bash
npm run dev      # Automatically checks and recreates functions.json
npm run build    # prebuild hook ensures file exists
```

The `ensure-functions-json.js` script runs automatically and:

- ✅ Creates functions.json if missing
- ✅ Fixes empty functions.json
- ✅ Repairs corrupted JSON
- ✅ Always includes health check function

#### 2. **On Dashboard Load (Runtime):**

When you login to Excel:

- Dashboard fetches functions from API
- Automatically generates & writes functions.json
- File is recreated with all current functions

### Manual Recovery

If you need to manually recover:

```bash
# Option 1: Run the ensure script
node scripts/ensure-functions-json.js

# Option 2: Restart dev server
npm run dev

# Option 3: Fetch from API
node scripts/generate-functions-from-api.js
```

### What Gets Created

**Minimal functions.json** (if deleted):

```json
{
  "functions": [
    {
      "id": "HEALTH",
      "name": "HEALTH",
      "description": "Returns ORF Tool health status"
    }
  ]
}
```

**After Login** (runtime update):

```json
{
  "functions": [
    {
      "id": "HEALTH",
      "name": "HEALTH"
    },
    {
      "id": "AHSAN_TEST2",
      "name": "AHSAN_TEST2"
      // All your API functions...
    }
  ]
}
```

### Git Ignore

The file is **NOT** in `.gitignore` because:

- It needs to exist for build to work
- Contains at least a health check function
- Gets auto-updated at runtime

### Safety Features

1. ✅ **Pre-build check** - Validates before every build
2. ✅ **Runtime regeneration** - Updates on every login
3. ✅ **Automatic backup** - Node.js API creates backups
4. ✅ **Error handling** - Graceful fallback to minimal version

### Common Scenarios

| Scenario                | What Happens                 | Action Needed     |
| ----------------------- | ---------------------------- | ----------------- |
| File deleted            | Auto-recreated on next build | ✅ None           |
| File empty              | Populated with health check  | ✅ None           |
| File corrupted          | Recreated from scratch       | ✅ None           |
| Git checkout removes it | Recreated on `npm run dev`   | ✅ None           |
| Runtime update fails    | Keeps existing file          | ⚠️ Check API logs |

### Troubleshooting

**If functions still don't appear:**

1. **Check file exists:**

   ```bash
   cat src/functions/functions.json
   cat dist/functions.json
   ```

2. **Verify both servers running:**

   ```bash
   lsof -i :3000,3001
   # Should show webpack + API server
   ```

3. **Force regeneration:**

   ```bash
   rm src/functions/functions.json
   npm run dev
   ```

4. **Check Excel loaded new file:**
   - Close Excel completely
   - Restart Excel
   - Load add-in
   - Check autocomplete

### Prevention

The system is designed to be **self-healing**:

- Never manually edit `functions.json`
- Let the system manage it automatically
- If you need custom functions, add them via API
- Runtime updates handle everything

---

**TL;DR:** You can safely delete `functions.json` - it will automatically recreate itself! 🎉


