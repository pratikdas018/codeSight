const loaders: Record<string, () => Promise<unknown>> = {
  "/playground": () => import("../pages/HomePage"),
  "/tools": () => import("../pages/platform/DeveloperToolsPage"),
  "/algorithms": () => import("../pages/platform/AlgorithmExplorerPage"),
  "/data-structures": () => import("../pages/platform/DataStructureExplorerPage"),
  "/learn": () => import("../seo/GuidePage"),
};
const loaded = new Set<string>();
export function prefetchRoute(path: string) {
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (!navigator.onLine || device.connection?.saveData || /(^|-)2g$/.test(device.connection?.effectiveType ?? "") ||
      (device.deviceMemory !== undefined && device.deviceMemory < 4) || (device.hardwareConcurrency && device.hardwareConcurrency < 4)) return;
  const load = loaders[path];
  if (!load || loaded.has(path)) return;
  loaded.add(path);
  void load().catch(() => loaded.delete(path));
}
