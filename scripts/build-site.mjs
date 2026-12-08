import { copyFile, mkdir, readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const files = ['index.html', 'styles.css', 'app.js', 'data/vehicles.json'];
const data = JSON.parse(await readFile(new URL('data/vehicles.json', root), 'utf8'));

for (const dataset of ['registrations', 'production', ...(data.segments ? ['segments'] : [])]) {
  if (!data[dataset]?.years?.length) {
    throw new Error(`The ${dataset} dataset must contain at least one year.`);
  }
}

await mkdir(new URL('data/', output), { recursive: true });
await Promise.all(files.map(file => copyFile(new URL(file, root), new URL(file, output))));
console.log(`Built Motor Index with ${files.length} files in dist/.`);
