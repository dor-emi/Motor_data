# Motor Index

Motor Index is a dashboard for Indian vehicle registrations and production. Explore the industry, individual manufacturers, and vehicle categories. Compare up to six entries from one dataset by volume, market share, or year-on-year growth. Open an entry to review its profile or save it to the watchlist in your browser.

## Data coverage

| Dataset | Years shown |
| --- | --- |
| Annual registrations | From 2016 through the latest complete calendar year for national totals, vehicle classes, categories, fuel, emissions, and leading manufacturers |
| Annual makers by segment | From 2016 through the latest complete calendar year for published leaders in five VAHAN vehicle groups |
| Vehicle production | FY 2016–17 to FY 2025–26 for the four major segments |
| Monthly registrations | January 2021–August 2026 |
| Detailed makers by segment | 2020–2025 |

Open **Category View** to compare manufacturers by market share with one column per calendar year. The default window ends at the latest complete year. The **Ending year** selector moves the window as new data becomes available. Hover a cell or export CSV to see the maker count and category total used for the calculation.

The annual VAHAN source includes active and archived records. It covers manufacturers that appeared in a published annual leaderboard and uses verified maker reports to fill additional years for those companies. Figures that could not be verified appear as dashes. The separate monthly RTO and detailed maker snapshots have different coverage.

The [annual refresh workflow](.github/workflows/refresh-vahan.yml) checks monthly for a new complete calendar year. Run it manually from GitHub Actions or run `python3 scripts/refresh-vahan-history.py` from the repository root. The refresh requires VAHAN to report all four quarters and reconciles them with the annual totals before replacing the snapshot.

## Build locally

```sh
npm run build
python3 -m http.server 3000 --directory dist
```

Open [http://localhost:3000](http://localhost:3000). The frontend builds with Node.js and has zero package dependencies. The dashboard uses its bundled data snapshot by default.

### Run with the API

Install the API dependencies in a Python virtual environment, then start the server from the repository root.

```sh
pip install -r backend/requirements.txt
python -m uvicorn backend.server:app --host 127.0.0.1 --port 3012
```

In a second terminal, build and serve the frontend with the API origin.

```sh
VEHICLE_API_URL=http://127.0.0.1:3012 npm run build
python3 -m http.server 3000 --directory dist
```

The API serves `GET /health` and `GET /api/vehicles`. The dashboard loads the bundled snapshot when the API response is unavailable.

## Deploy publicly on Vercel and Render

Use the `motor_public_screener` branch for both services. Choose **Hobby** in Vercel for personal, non-commercial use and the **Free** web service on Render. Both platforms provide a public subdomain. [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Render Free](https://render.com/docs/free)

### 1. Create the Vercel frontend

1. In Vercel, select **Add New → Project** and import `dor-emi/Motor_data`.
2. Leave **Root Directory** at the repository root and choose **Other** as the framework. The repository's `vercel.json` sets the build command to `npm run build` and the output directory to `dist`.
3. Deploy, then copy the production origin shown under **Domains**, for example `https://your-project.vercel.app`.
4. In **Settings → Environments → Production → Branch Tracking**, set the production branch to `motor_public_screener`. Confirm the next production deployment shows that branch. [Vercel Git deployments](https://vercel.com/docs/git#production-branch)

### 2. Create the free Render API

1. In Render, select **New → Blueprint** and connect `dor-emi/Motor_data`. Select `motor_public_screener` as the Blueprint branch. The root `render.yaml` creates the **Free** Python web service and sets its deploy branch and health check.
2. When asked for `ALLOWED_ORIGINS`, enter the exact Vercel production origin from step 1. Use a comma-separated list if you add another production domain.
3. Apply the Blueprint. Once the service is live, copy its `https://…onrender.com` origin and open its `/health` path. It should return `{"status":"ok"}`. [Render Blueprint guide](https://render.com/docs/infrastructure-as-code)

### 3. Connect the frontend to the API

1. In Vercel, add the **Production** environment variable `VEHICLE_API_URL` with the Render origin, for example `https://your-service.onrender.com`. Use the origin alone.
2. Create a **Production** deployment from `motor_public_screener` with the new variable. Check the deployment's source branch before sharing its production domain. [Vercel environment variables](https://vercel.com/docs/environment-variables)
3. In a private browser window, open the production domain and visit `/#category`. Verify the market-share table loads without signing in. Share the production domain.

The annual refresh still publishes verified data to `main`. The public API follows that snapshot through a five-minute cache. If the free Render instance is waking up, the frontend tries the same public snapshot on GitHub, then uses its bundled copy if both sources are unavailable. See **Data sources** for coverage and methodology.
