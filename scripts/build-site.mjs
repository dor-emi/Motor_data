import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const files = ['index.html', 'styles.css', 'app.js', 'data/vehicles.json'];
const data = JSON.parse(await readFile(new URL('data/vehicles.json', root), 'utf8'));
const { snapshotUrl } = JSON.parse(await readFile(new URL('data/public-source.json', root), 'utf8'));
const apiUrl = process.env.VEHICLE_API_URL?.trim();

if (apiUrl) {
  const address = new URL(apiUrl);
  if (!['http:', 'https:'].includes(address.protocol) || address.username || address.password ||
      address.search || address.hash || address.pathname !== '/') {
    throw new Error('VEHICLE_API_URL must be an HTTP(S) origin, such as https://motor-index-api.onrender.com.');
  }
}

for (const dataset of ['registrations', 'production', ...(data.segments ? ['segments'] : [])]) {
  if (!data[dataset]?.years?.length) {
    throw new Error(`The ${dataset} dataset must contain at least one year.`);
  }
}

await mkdir(new URL('data/', output), { recursive: true });
await Promise.all(files.map(file => copyFile(new URL(file, root), new URL(file, output))));
await writeFile(new URL('config.json', output), JSON.stringify({
  apiUrl: apiUrl || '',
  snapshotUrl: apiUrl ? snapshotUrl : '',
}));
console.log(`Built Motor Index with ${files.length + 1} files in dist/.`);
