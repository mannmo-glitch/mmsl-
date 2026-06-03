# TL Marketing Assistant

A static React prototype for generating 4:5 social media poster inputs for restaurants.

This repository is ready to upload to GitHub and publish with GitHub Pages.

## What is included

- `index.html` — the app entry point. This is the original HTML prototype renamed so GitHub Pages can serve it automatically.
- `.nojekyll` — tells GitHub Pages to serve the static files directly without Jekyll processing.
- `.gitignore` — ignores common local/system files.

## How to upload to GitHub

### Option A — GitHub website upload

1. Create a new repository on GitHub, for example `tl-marketing-assistant`.
2. Upload these files into the root of the repository:
   - `index.html`
   - `README.md`
   - `.nojekyll`
   - `.gitignore`
3. Commit the files.
4. Go to **Settings → Pages**.
5. Under **Build and deployment**, select **Deploy from a branch**.
6. Choose the `main` branch and `/ (root)`, then click **Save**.
7. After GitHub finishes deploying, open the published site from the Pages section.

### Option B — Git command line

```bash
git init
git add .
git commit -m "Initial static site"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/tl-marketing-assistant.git
git push -u origin main
```

Then enable GitHub Pages in **Settings → Pages** using `main` and `/ (root)`.

## Notes

- This version uses CDN links for Tailwind CSS, React, ReactDOM, Babel, and external Unsplash background images.
- No build step is needed.
- The file upload previews are client-side only in this prototype.
- The “Generate” button currently simulates generation; it does not call a real AI API yet.

## Suggested next step

For production, consider converting this into a Vite/React project and adding a backend or serverless function before connecting any private API keys.
