# QAIC — Deployment, Configuration & Operations Guide (100% Free Stack)

This guide covers deploying **Quality Assurance Intelligence Cloud (QAIC)** using only free Google services and GitHub Pages.

---

## 1. Prerequisites (All Free)

1. A Google Account (consumer `@gmail.com` or Google Workspace).
2. A free **Google AI Studio** Gemini API key (optional, for AI completeness pre-checks).
3. A **GitHub Free** account (for source control and static frontend hosting on GitHub Pages).
4. **Node.js 18+ LTS** installed locally for building/testing the React + TypeScript frontend.

---

## 2. Backend Setup (Google Apps Script + Sheets + Drive)

### Step 2.1 — Create the Apps Script Project
1. Go to [https://script.google.com/](https://script.google.com/) and click **New project**.
2. Name the project `QAIC Backend`.
3. Create the following 9 script files inside the Apps Script editor, copying the exact contents from your repository's `backend/` folder:
   - `Config.gs`
   - `Database.gs`
   - `Auth.gs`
   - `DriveService.gs`
   - `GeminiService.gs`
   - `NotificationService.gs`
   - `Controllers.gs`
   - `Triggers.gs`
   - `Code.gs`
4. Remove the default `myFunction` stub if unused and save (`Ctrl+S`).

### Step 2.2 — Configure Script Properties (Secrets Stay Server-Side)
In Apps Script, open **Project Settings (gear icon) → Script Properties → Add script property**:

| Property Key | Required? | Example / Notes |
| :--- | :--- | :--- |
| `ADMIN_EMAIL` | **Yes** | Your Super Admin login email (receives lead/backup alerts). |
| `INITIAL_ADMIN_PASSWORD` | **Yes (temporary)** | Minimum 10 characters; used once by `setupDatabase()` to create the initial `SUPER_ADMIN` user. |
| `GEMINI_API_KEY` | Optional | Free-tier API key from Google AI Studio. If omitted, AI checks cleanly fall back to `AI_SKIPPED_MANUAL`. |
| `APP_PUBLIC_URL` | Recommended | Your GitHub Pages URL (e.g., `https://<username>.github.io/<repo>/`) for email CTA links. |
| `QAIC_TAX_PCT` | Optional | Defaults to `18` (18% GST). |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash`. |

### Step 2.3 — Bootstrap the 17-Sheet Database & Automated Triggers
1. In the Apps Script editor toolbar, select `setupDatabase` from the function dropdown and click **Run**.
2. Grant the requested Google permissions (Google Sheets, Google Drive, Gmail, Google Calendar, External Requests).
3. Check **Execution log** to confirm `QAIC setupDatabase completed` along with your new `QAIC_Production_DB` Spreadsheet ID and `QAIC_Tenant_Vault` Drive folder ID.
4. **Security Hygiene:** Return to **Project Settings → Script Properties** and **delete `INITIAL_ADMIN_PASSWORD`** now that the `SUPER_ADMIN` account hash has been stored in the `Users` sheet.
5. Select `installAutomatedTriggers` in the function dropdown and click **Run** to register:
   - `runDailyDigestJob` (Daily 08:00)
   - `runRenewalCheckJob` (Daily 09:00)
   - `runWeeklyDigestJob` (Mondays 07:00)
   - `runWeeklyBackupJob` (Sundays 02:00)

### Step 2.4 — Deploy as a Web App
1. Click **Deploy → New deployment**.
2. Select type: **Web app**.
3. Set **Execute as:** `Me`.
4. Set **Who has access:** `Anyone`.
5. Click **Deploy** and copy the resulting **Web app URL** (ends in `/exec`).
6. Verify deployment by opening `<YOUR_EXEC_URL>?action=health` in a browser. Confirm it returns:
   ```json
   {"ok":true,"data":{"status":"ok","service":"Quality Assurance Intelligence Cloud",...}}
