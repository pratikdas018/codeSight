import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
const root = path.resolve('frontend/dist');
const manifest = JSON.parse(fs.readFileSync(path.join(root, '.vite/manifest.json'), 'utf8'));
const report = {};
for (const [key, entry] of Object.entries(manifest)) {
  if (!entry.isEntry && !/HomePage|DeveloperToolsPage|PublicLandingPage|AlgorithmExplorerPage|DataStructureExplorerPage|BigOExplorer|RegexStudio|BitwiseLab/.test(key)) continue;
  const visited = new Set();
  function collect(id) {
    if (visited.has(id)) return;
    visited.add(id);
    for (const dependency of manifest[id]?.imports ?? []) collect(dependency);
  }
  collect(key);
  const bytes = fs.readFileSync(path.join(root, entry.file));
  let graphBytes = 0, graphGzip = 0;
  for (const id of visited) {
    const content = fs.readFileSync(path.join(root, manifest[id].file));
    graphBytes += content.length; graphGzip += gzipSync(content).length;
  }
  report[key] = { chunkBytes: bytes.length, chunkGzip: gzipSync(bytes).length, staticGraphBytes: graphBytes, staticGraphGzip: graphGzip };
}
console.log(JSON.stringify(report, null, 2));
