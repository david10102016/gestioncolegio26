Cloud Run deployment (ready-to-run)

This project already contains a small proxy server in `server/` with a production `Dockerfile`.
Below are step-by-step commands to build, push and deploy to Google Cloud Run. These steps must be run on a machine with `gcloud` CLI installed and the project billing enabled (Blaze).

Prerequisites:
- Install Google Cloud SDK: https://cloud.google.com/sdk/docs/install
- Authenticate: `gcloud auth login`
- Select project: `gcloud config set project gestioncolegio-325df`
- Enable required APIs:
  - `gcloud services enable run.googleapis.com containerregistry.googleapis.com artifactregistry.googleapis.com`
- Ensure billing is enabled for the project.

Build and push (gcr):
```bash
# from repository root
cd server
# choose a region e.g. us-central1 and image name
IMAGE=gcr.io/$(gcloud config get-value project)/sistema-colegios-proxy:latest
# build
docker build -t $IMAGE .
# push
docker push $IMAGE
```
Deploy to Cloud Run:
```bash
gcloud run deploy sistema-colegios-proxy \
  --image $IMAGE \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars CLOUDINARY_CLOUD_NAME=your_cloud_name,CLOUDINARY_API_KEY=your_key,CLOUDINARY_API_SECRET=your_secret,ALLOWED_ORIGIN="*"
```
Notes:
- Replace `your_*` with real Cloudinary credentials stored as env vars or use Secret Manager.
- If you prefer Artifact Registry instead of gcr, adapt the image name accordingly.
- After deployment Cloud Run provides a public HTTPS URL; the frontend can call `/api/proxy/pdf?public_id=...` to stream PDFs.

PowerShell convenience (deploy_cloudrun.ps1):
- I included a sample script `deploy_cloudrun.ps1` you can run locally to build+push+deploy (requires docker and gcloud configured).

Security:
- Do NOT store Cloudinary API secrets in repo. Use `gcloud secrets` or set env vars in Cloud Run service settings.
- Restrict `ALLOWED_ORIGIN` to your site domains in production.
