# ==============================================================================
# QAIC Frontend Environment Configuration Template
# Copy this file to ".env" for local development and set matching repository
# variables/secrets in GitHub Actions or local build environment.
#
# SECURITY WARNING:
# NEVER place GEMINI_API_KEY, Google Sheet IDs, passwords, or private tokens
# in this file or any VITE_* variable. All secrets belong exclusively in
# Google Apps Script PropertiesService.
# ==============================================================================

# Deployed Google Apps Script Web App URL (ends in /exec)
VITE_GAS_API_URL=https://script.google.com/macros/s/REPLACE_WITH_YOUR_DEPLOYMENT_ID/exec

# Brand & Public Contact Configuration (Configurable without code edits)
VITE_APP_NAME=Quality Assurance Intelligence Cloud
VITE_APP_SHORT_NAME=QAIC
VITE_SUPPORT_EMAIL=support@example-qaic.com

# Configurable Social Media & Channel Links (Displayed in Footer)
VITE_SOCIAL_LINKEDIN=https://www.linkedin.com/
VITE_SOCIAL_X=https://x.com/
VITE_SOCIAL_YOUTUBE=https://www.youtube.com/
