# Build, push and deploy to Cloud Run (PowerShell)
# Usage: Open PowerShell, run: .\deploy_cloudrun.ps1

param(
  [string]$Project = "gestioncolegio-325df",
  [string]$Region = "us-central1",
  [string]$ServiceName = "sistema-colegios-proxy",
  [string]$ImageTag = "latest"
)

if (-not (Get-Command gcloud -ErrorAction SilentlyContinue)) {
  Write-Error "gcloud CLI not found. Install Google Cloud SDK first."
  exit 1
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Error "Docker CLI not found. Install Docker Desktop first."
  exit 1
}

Write-Host "Building image..."
$projectId = (gcloud config get-value project) -replace "\n",""
if (-not $projectId) { gcloud config set project $Project; $projectId = $Project }
$image = "gcr.io/$projectId/$ServiceName:$ImageTag"

Push-Location server
docker build -t $image .
docker push $image
Pop-Location

Write-Host "Deploying to Cloud Run..."
$envVars = "CLOUDINARY_CLOUD_NAME=REPLACE,CLOUDINARY_API_KEY=REPLACE,CLOUDINARY_API_SECRET=REPLACE,ALLOWED_ORIGIN=*"

gcloud run deploy $ServiceName --image $image --platform managed --region $Region --allow-unauthenticated --set-env-vars $envVars

Write-Host "Done. If successful, gcloud printed the service URL above."