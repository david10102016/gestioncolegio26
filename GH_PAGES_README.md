Publish to GitHub Pages (one-time setup)

This repo now contains a GitHub Action that will auto-publish the static website to GitHub Pages on pushes to the `main` branch. The workflow builds a small `gh-pages-build` directory containing only the public-site files and publishes it to the `gh-pages` branch.

Steps for you to finish (local machine):

1) Initialize a git repo (if not already), add remote and push to GitHub (replace URL):

```bash
git init
git add .
git commit -m "Prepare site + GH Pages workflow"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo>.git
git push -u origin main
```

2) After push, GitHub Actions will run and publish to the `gh-pages` branch automatically.
3) Enable GitHub Pages in the repository settings: select `gh-pages` branch and `/ (root)` folder.
4) Your site will be available at `https://<your-username>.github.io/<repo>/`.

If you prefer I prepare a Netlify/Vercel workflow instead, tell me and I will add it.
