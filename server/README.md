# Proxy server for Cloudinary PDFs

This small Express server proxies raw PDF files from Cloudinary using the Admin API. Use it when direct delivery from Cloudinary is blocked by account restrictions.

Setup

1. Copy `.env.example` to `.env` and fill Cloudinary credentials.

2. Install dependencies and start:

````markdown
# Proxy server for Cloudinary PDFs

This small Express server proxies raw PDF files from Cloudinary using the Admin API. Use it when direct delivery from Cloudinary is blocked by account restrictions.

Setup

1. Copy `.env.example` to `.env` and fill Cloudinary credentials.

2. Install dependencies and start locally:

```bash
cd server
npm install
npm start
```

3. Example request from frontend:

`GET http://localhost:4000/api/proxy/pdf?public_id=folder/name.pdf`

Production (Firebase Functions)

1. Configure Cloudinary credentials for Functions (use `firebase functions:config:set`):

```bash
firebase functions:config:set cloudinary.cloud_name="TU_CLOUD" cloudinary.api_key="TU_KEY" cloudinary.api_secret="TU_SECRET"
```

2. Install dependencies and deploy functions + hosting:

```bash
cd functions
npm install
cd ..
firebase deploy --only functions,hosting
```

Notes:
- The `firebase.json` in this repo is already configured to rewrite `/api/**` to the function named `proxy`.
- If you prefer Cloud Run instead, see earlier Cloud Run instructions in this README (kept for reference).

Notes
- The `run` rewrite requires the Cloud Run service name and region.
- Set `ALLOWED_ORIGIN` to your production Hosting origin to tighten CORS.
- If you prefer Cloud Functions, adapt `index.js` to export an HTTP function.

Security
- The proxy validates the Cloudinary `resource` returned by the Admin API and only proxies Cloudinary-hosted URLs.
- Keep Cloudinary API secrets on the server (env) and never in client code.

Troubleshooting
- If PDFs still show as blocked by Cloudinary, confirm the resource `resource_type: 'raw'` and that `secure_url` exists.
- Check Cloud Run logs (`gcloud logging read`) or Cloud Run console for errors when deployed.

CI / GitHub Actions
-------------------
You can automate build & deploy with the included GitHub Actions workflow `.github/workflows/deploy-proxy.yml`.

Required repository secrets:
- `GCP_SA_KEY` — the JSON content of a service account with permissions to Cloud Build and Cloud Run (paste full JSON).
- `GCP_PROJECT` — the GCP project id (e.g. `gestioncolegio-325df`).
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — credentials for Cloudinary.

After adding secrets, trigger the workflow from the Actions tab or push to the `server/` folder.

````
