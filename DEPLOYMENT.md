# Free deployment: Cloudflare Pages + Render

This application uses Cloudflare Pages for the Angular site and Render for the
Spring Boot API. No database is required.

## 1. Publish the repository to GitHub

Create a private GitHub repository, then run from the repository root:

```powershell
git init
git add .
git commit -m "Prepare Cloudflare Pages and Render deployment"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USER/YOUR_REPOSITORY.git
git push -u origin main
```

The root `.gitignore` prevents local dependencies and build output from being
uploaded.

## 2. Deploy the API on Render

1. Connect GitHub in Render and select **New > Web Service**.
2. Select this repository and choose the `backend` root directory.
3. Select the **Docker** runtime and the **Free** instance type.
4. Set the health check path to `/actuator/health` and deploy.
5. Copy the public URL, for example `https://finance-api.onrender.com`.
6. In **Environment**, set `APP_CORS_ALLOWED_ORIGINS` to the Cloudflare Pages
   URL created in the next section, such as `https://finance-web.pages.dev`.

The Docker image respects Render's `PORT` variable. Render Free is intended for
hobby projects: it sleeps after 15 minutes without inbound traffic and the next
request can take about a minute to start the API.

## 3. Deploy the frontend on Cloudflare Pages

1. Replace `YOUR_RENDER_SERVICE` in
   `web/src/environments/environment.production.ts` with the Render service
   hostname from step 2, commit it, and push `main`.
2. In Cloudflare, open **Workers & Pages > Create > Pages > Import an existing
   Git repository**, and select this repository.
3. Set the root directory to `web`, production branch to `main`, build command
   to `npm run build`, and build output directory to `dist/web/browser`.
4. Deploy and copy the generated `https://<project>.pages.dev` URL.
5. Return to Render and set `APP_CORS_ALLOWED_ORIGINS` to that Pages URL, then
   save and deploy the API.

Cloudflare Pages will rebuild the site for each push to `main`. Render will do
the same for the API.

## 4. Verify

- Open `https://<render-service>.onrender.com/actuator/health` and expect an
  `UP` response.
- Open the Pages URL and load a quote or chart.
- Open the live quotes page and confirm Server-Sent Events connect.

The API's outbound Yahoo Finance requests and WebSocket connection are retained;
only browser-to-API requests move to the Render URL.
