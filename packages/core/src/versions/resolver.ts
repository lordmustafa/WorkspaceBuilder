import type { PackageRef, PackageRegistry } from '../types/index.js';

export interface ResolvedPackageVersion {
  version: string;
  source: 'live' | 'fallback';
  registry: PackageRegistry;
}

const versionCache = new Map<string, ResolvedPackageVersion>();

async function fetchWithTimeout(
  url: string,
  fetchFn: typeof fetch,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'WorkspaceBuilder/1.0' },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function queryRegistryLatest(
  pkg: PackageRef,
  fetchFn: typeof fetch,
  timeoutMs: number
): Promise<string | null> {
  try {
    if (pkg.registry === 'npm') {
      const encoded = encodeURIComponent(pkg.name);
      const res = await fetchWithTimeout(`https://registry.npmjs.org/${encoded}/latest`, fetchFn, timeoutMs);
      if (!res.ok) return null;
      const data = (await res.json()) as { version?: string };
      return data.version || null;
    }

    if (pkg.registry === 'pypi') {
      const res = await fetchWithTimeout(`https://pypi.org/pypi/${encodeURIComponent(pkg.name)}/json`, fetchFn, timeoutMs);
      if (!res.ok) return null;
      const data = (await res.json()) as { info?: { version?: string } };
      return data.info?.version || null;
    }

    if (pkg.registry === 'crates') {
      const res = await fetchWithTimeout(`https://crates.io/api/v1/crates/${encodeURIComponent(pkg.name)}`, fetchFn, timeoutMs);
      if (!res.ok) return null;
      const data = (await res.json()) as { crate?: { max_stable_version?: string; max_version?: string } };
      return data.crate?.max_stable_version || data.crate?.max_version || null;
    }

    if (pkg.registry === 'pubdev') {
      const res = await fetchWithTimeout(`https://pub.dev/api/packages/${encodeURIComponent(pkg.name)}`, fetchFn, timeoutMs);
      if (!res.ok) return null;
      const data = (await res.json()) as { latest?: { version?: string } };
      return data.latest?.version || null;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves latest package versions from live registries (npm, PyPI, crates.io, pub.dev)
 * with graceful fallback to curated stable versions when offline or unreachable.
 */
export async function resolveLatestVersions(
  packages: PackageRef[],
  options?: {
    offline?: boolean;
    fetchFn?: typeof fetch;
    timeoutMs?: number;
  }
): Promise<Record<string, ResolvedPackageVersion>> {
  const uniqueMap = new Map<string, PackageRef>();
  for (const pkg of packages) {
    uniqueMap.set(`${pkg.registry}:${pkg.name}`, pkg);
  }

  const results: Record<string, ResolvedPackageVersion> = {};
  const fetchFn = options?.fetchFn ?? (typeof fetch !== 'undefined' ? fetch : undefined);
  const timeoutMs = options?.timeoutMs ?? 2500;
  const offline = options?.offline || !fetchFn;

  const entries = [...uniqueMap.values()];

  await Promise.all(
    entries.map(async (pkg) => {
      const cacheKey = `${pkg.registry}:${pkg.name}`;

      if (offline) {
        results[pkg.name] = {
          version: pkg.fallbackVersion,
          source: 'fallback',
          registry: pkg.registry,
        };
        return;
      }

      const cached = versionCache.get(cacheKey);
      if (cached) {
        results[pkg.name] = cached;
        return;
      }

      const liveVersion = await queryRegistryLatest(pkg, fetchFn, timeoutMs);
      const resolved: ResolvedPackageVersion = liveVersion
        ? { version: liveVersion, source: 'live', registry: pkg.registry }
        : { version: pkg.fallbackVersion, source: 'fallback', registry: pkg.registry };

      if (liveVersion) {
        versionCache.set(cacheKey, resolved);
      }
      results[pkg.name] = resolved;
    })
  );

  return results;
}

export function clearVersionCache(): void {
  versionCache.clear();
}
