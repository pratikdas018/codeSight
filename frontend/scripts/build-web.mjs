import { spawnSync } from "node:child_process";

// Use the npm executable that launched this script. A frontend-only install
// must not depend on cross-env being available from the repository root.
const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error("Run this script with npm run build:web.");

const result = spawnSync(process.execPath, [npmCli, "run", "build"], {
  stdio: "inherit",
  env: { ...process.env, SEO_BUILD: "1" },
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
