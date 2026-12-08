# Motor Index

Motor Index is an interactive dashboard for comparing vehicle registrations and production in India. It ships with three data snapshots and runs as a static website. Both hosting platforms serve the same files independently.

## Build locally

```sh
npm run build
python3 -m http.server 3000 --directory dist
```

The build needs Node.js and has zero package dependencies. It validates that the snapshots are present and copies the dashboard and data into `dist/`.

## Deploy

- **Vercel** — Import the repository as a project. The included `vercel.json` sets the build command and output directory. A signed-in CLI can also deploy this directory with `vercel --prod`. [Vercel deployment guide](https://vercel.com/docs/deployments)
- **Render** — Create a Blueprint linked to the repository. The included `render.yaml` creates a Static Site. For manual setup, use the build command `npm run build` and the publish directory `dist`. [Render Static Sites guide](https://render.com/docs/static-sites)

The site uses the bundled snapshot and requires no runtime credentials. See **Data sources** in the dashboard for date ranges, attribution, and calculation details.
