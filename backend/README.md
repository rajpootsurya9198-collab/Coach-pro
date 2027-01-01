# CoachingPro Production Backend (Option C)

A lightweight Express + `@google/genai` + Firebase Admin backend designed for **Google Cloud Run**. It keeps your `GEMINI_API_KEY` completely server-side while verifying Firebase Auth ID tokens and rate-limiting AI calls.

## Files

- `server.js` — `GET /healthz` and `POST /api/ai` proxy using `@google/genai` Interactions API (`store: false`, model allowlist: `gemini-helium`, `gemini-3.5-flash-lite`), CORS allowlist, payload validation, and optional Firebase ID token verification (`REQUIRE_AUTH=true`).
- `firestore.rules` — Owner-scoped prototype Firestore Security Rules for `/users/{userId}` and `/centres/{ownerUid}/...`.
- `Dockerfile` — Node.js 22 Alpine container image ready for Cloud Run.
- `.env.example` — Template for local environment variables (never commit real keys).

## Endpoints

- `GET /healthz` → `{ ok, service, authRequired, aiConfigured }`
- `POST /api/ai` → Body `{ model, system_instruction, input }`; requires `Authorization: Bearer <Firebase ID Token>` when `REQUIRE_AUTH=true`.

## Deploying to Google Cloud Run

Once you have a Google Cloud project connected (Starter Tier or billed project):

```bash
gcloud run deploy coachingpro-api \
  --source ./backend \
  --region us-east1 \
  --allow-unauthenticated \
  --set-env-vars="REQUIRE_AUTH=true,ALLOWED_ORIGINS=https://rajpootsurya9198-collab.github.io"
```

Store `GEMINI_API_KEY` in Cloud Run secrets/environment variables (never in GitHub or frontend JS), then paste the live Cloud Run URL into **CoachingPro → AI Studio → AI Setup → Cloud Run Backend Proxy URL**.

## Security Rules Note

`firestore.rules` is a prototype ruleset scoping every collection to its authenticated owner (`request.auth.uid == ownerUid`). Always audit/score and test before releasing to production.
