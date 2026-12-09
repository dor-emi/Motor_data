# Motor Index

Motor Index is a dashboard for Indian vehicle registrations and production. Explore the industry, individual manufacturers, and vehicle categories. Compare up to six entries from one dataset by volume, market share, or year-on-year growth. Open an entry to review its profile or save it to the watchlist in your browser.

## Data coverage

| Dataset | Years shown |
| --- | --- |
| Annual registrations | 2016–2025 for national totals, vehicle classes, categories, fuel, emissions, and the published top five manufacturers per year |
| Annual makers by segment | 2016–2025 for the published top five makers in each of five VAHAN vehicle groups |
| Vehicle production | FY 2016–17 to FY 2025–26 for the four major segments |
| Monthly registrations | January 2021–August 2026 |
| Detailed makers by segment | 2020–2025 |

The annual datasets open on the latest complete year with **Last 10 years** selected. Historical manufacturer reports leave figures blank when a maker falls outside the published top five. The annual VAHAN and monthly RTO snapshots may differ because their coverage and reporting methods differ.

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

## Deploy on Vercel and Render

1. Import the repository into **Vercel** from the repository root. The included `vercel.json` runs `npm run build` and publishes `dist`. [Vercel deployment guide](https://vercel.com/docs/deployments)
2. Create a **Render Blueprint** from the same repository and select the branch you want to deploy. The included `render.yaml` creates the Python API and configures its health check. Set `ALLOWED_ORIGINS` to your Vercel origin, such as `https://your-project.vercel.app`. Use a comma-separated list for multiple frontend origins. [Render Blueprint guide](https://render.com/docs/infrastructure-as-code)
3. Set `VEHICLE_API_URL` in Vercel to the Render service origin, then redeploy the frontend. Use the service URL without `/api/vehicles`.

The frontend and API use the snapshots committed with the project. See **Data sources** in the dashboard for date ranges, attribution, and calculation details.
