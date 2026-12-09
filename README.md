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

## Deploy on Vercel and Render

1. Import the repository into **Vercel** from the repository root. The included `vercel.json` runs `npm run build` and publishes `dist`. [Vercel deployment guide](https://vercel.com/docs/deployments)
2. Create a **Render Blueprint** from the same repository and select the branch you want to deploy. The included `render.yaml` creates the Python API and configures its health check. Set `ALLOWED_ORIGINS` to your Vercel origin, such as `https://your-project.vercel.app`. Use a comma-separated list for multiple frontend origins. [Render Blueprint guide](https://render.com/docs/infrastructure-as-code)
3. Set `VEHICLE_API_URL` in Vercel to the Render service origin, then redeploy the frontend. Use the service URL without `/api/vehicles`.

The frontend and API use the snapshots committed with the project. See **Data sources** in the dashboard for date ranges, attribution, and calculation details.
