# Gmail OAuth setup for LeadHut AI

The Gmail connector is a separate workspace integration. It does not reuse OAuth credentials from another project.

## Required hosting environment variables

Set these on the existing LeadHut AI Vercel project for Production (and Preview only if you want preview deployments to connect Gmail):

- `GOOGLE_CLIENT_ID`: OAuth 2.0 Web application client ID from the Google Cloud project.
- `GOOGLE_CLIENT_SECRET`: matching OAuth client secret.
- `GOOGLE_TOKEN_ENCRYPTION_KEY`: a base64-encoded 32-byte key used to encrypt stored access and refresh tokens.

Generate the encryption key locally with:

```bash
openssl rand -base64 32
```

Do not commit the generated key or paste it into source code. If the key is lost, previously stored Gmail tokens cannot be decrypted and the mailbox must be connected again.

Optional:
- `GOOGLE_REDIRECT_URI`: exact production callback URL registered in Google Cloud. The current project already has this setting.
- `APP_URL`: canonical public origin used for the post-OAuth return to the dashboard.

## Google Cloud configuration

1. Use a Google Cloud project dedicated to LeadHut AI.
2. Enable the Gmail API.
3. Configure the OAuth consent screen and add the account used for testing as a test user if the app remains in Testing.
4. Create an OAuth Client ID with application type **Web application**.
5. Add this exact Authorized redirect URI, using the canonical production origin:

```text
https://YOUR-PRODUCTION-DOMAIN/api/gmail/callback
```

6. Add the client ID and secret to the existing LeadHut AI Vercel project's environment variables, along with the generated encryption key.
7. Redeploy after the deployment limit clears, then use **Connect Gmail** in the Agent Command Center.

The app requests the user's email identity plus Gmail send and read-only scopes. OAuth state is single-use and expires after 10 minutes. Refresh/access tokens are encrypted with AES-256-GCM before being stored in Neon.

## Current capability boundary

This integration connects and stores the mailbox authorization securely. It does not yet send messages or sync replies. Those actions require separate implementation, audit logging, recipient safeguards, opt-out/suppression handling, and explicit approval of outbound messages. No email is sent during account connection.
