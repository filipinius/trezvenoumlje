import type { EnvConfig } from './env';

const PASS_THROUGH = /^(#|[a-z][a-z0-9+.-]*:)/i;

export function withBase(path: string, basePath: string): string {
  if (PASS_THROUGH.test(path)) return path;
  if (!path.startsWith('/')) throw new Error(`Internal path must start with "/": ${path}`);
  if (basePath !== '/' && path.startsWith(basePath)) return path;
  return basePath.replace(/\/$/, '') + path;
}

export function absoluteUrl(path: string, cfg: EnvConfig): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return path;
  return cfg.siteUrl + withBase(path, cfg.basePath);
}
