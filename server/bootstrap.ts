// Entry-point helpers for server.ts, kept free of import-time side effects so tests can call them
// directly with injected dependencies (no child processes, real signals, or process.exit).
import fs from 'fs';
import type http from 'http';
import path from 'path';
import type { Express } from 'express';
import { hostnameOf, LOCAL_HOSTNAMES } from './hostCheck';

/** One-line, secret-free description of an error for logs. */
export function describeError(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** A startup setting is invalid; server.ts prints the message and exits with code 1. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export const DEFAULT_PORT = 5000;

/** Strict port parse: only plain digits in 1–65535 (parseInt would accept "5000abc"). */
export function parsePort(raw: string | undefined, fallback = DEFAULT_PORT): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = raw.trim();
  const port = /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigError(`Invalid PORT "${raw}": expected a whole number from 1 to 65535`);
  }
  return port;
}

/**
 * API_RATE_LIMIT → requests per minute per client on /api. Unset or blank → undefined (createApp's
 * default, 300). Set by scripts/e2e-api.mjs: every Playwright worker reaches the API through Vite's
 * proxy as one client, so a parallel run could otherwise hit a 429 (B233). Strict whole number ≥ 1.
 */
export function parseRateLimit(raw: string | undefined): number | undefined {
  if (raw === undefined || raw.trim() === '') return undefined;
  const value = raw.trim();
  const limit = /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new ConfigError(`Invalid API_RATE_LIMIT "${raw}": expected a whole number of requests per minute, 1 or more`);
  }
  return limit;
}

/**
 * MOVIES_CSV → the catalogue file's absolute path. Unset or blank → `<cwd>/src/movies.csv`,
 * returned unchecked (today's behaviour). A set value is resolved against `cwd` and must not be a
 * directory; a file that doesn't exist yet is fine (empty catalogue, created by the first import)
 * as long as its folder exists — a missing folder is nearly always a typo, and would otherwise only
 * surface as a 500 on the first import. Other stat errors are left to the catalogue load to report.
 */
export function resolveCsvPath(
  raw: string | undefined,
  cwd: string,
  statSync: (p: string) => { isDirectory(): boolean } = fs.statSync,
): string {
  const value = raw?.trim() ?? '';
  if (value === '') return path.join(cwd, 'src', 'movies.csv');
  const resolved = path.resolve(cwd, value);
  const isDirectory = (p: string): boolean | 'missing' | 'unknown' => {
    try {
      return statSync(p).isDirectory();
    } catch (err) {
      // A path under a regular file is ENOTDIR on POSIX (ENOENT on Windows): missing either way.
      const code = (err as NodeJS.ErrnoException).code;
      return code === 'ENOENT' || code === 'ENOTDIR' ? 'missing' : 'unknown';
    }
  };
  const target = isDirectory(resolved);
  if (target === true) {
    throw new ConfigError(`MOVIES_CSV "${value}" is a directory (${resolved}); it must name the catalogue file, e.g. ${path.join(resolved, 'movies.csv')}`);
  }
  if (target === 'missing') {
    const folder = path.dirname(resolved);
    const parent = isDirectory(folder);
    if (parent === 'missing') {
      throw new ConfigError(`MOVIES_CSV "${value}": the folder ${folder} does not exist; create it or fix the path`);
    }
    if (parent === false) {
      throw new ConfigError(`MOVIES_CSV "${value}": ${folder} is a file, not a folder; fix the path`);
    }
  }
  return resolved;
}

/**
 * TRUST_PROXY → Express 'trust proxy'. Unset/empty/"false" → undefined (not trusted, the default);
 * digits → hop count; "true" → ConfigError (it trusts every X-Forwarded-For hop, so any client
 * could choose its own rate-limit key); anything else (e.g. "loopback" or an IP/CIDR list) is
 * passed through for Express to interpret.
 */
export function parseTrustProxy(raw: string | undefined): number | string | undefined {
  const value = raw?.trim() ?? '';
  if (value === '' || value.toLowerCase() === 'false') return undefined;
  if (value.toLowerCase() === 'true') {
    throw new ConfigError(
      `TRUST_PROXY="${raw}" would trust any client's X-Forwarded-For header; set the number of proxies in front of the server (usually 1) or their addresses (e.g. "loopback")`,
    );
  }
  if (/^\d+$/.test(value)) return Number(value);
  return value;
}

/** ALLOWED_HOSTS: comma-separated host names (ports and case ignored); blanks dropped. */
export function parseAllowedHosts(raw: string | undefined): string[] {
  return (raw ?? '').split(',').map((h) => hostnameOf(h)).filter((h) => h !== '');
}

const WILDCARD_HOSTS = new Set(['0.0.0.0', '[::]']);

/**
 * The host names the server answers to: the local names, its own listen address when that is a
 * specific one, and ALLOWED_HOSTS. `null` (check off) when it listens on every interface and no
 * extra names are configured: LAN clients' IPs and mDNS names can't be guessed.
 */
export function resolveAllowedHosts(listenHost: string, extra: readonly string[]): Set<string> | null {
  const own = hostnameOf(listenHost);
  const wildcard = WILDCARD_HOSTS.has(own);
  if (wildcard && extra.length === 0) return null;
  return new Set([...LOCAL_HOSTNAMES, ...(wildcard ? [] : [own]), ...extra]);
}

/** The --production flag (what `npm run server:prod` passes) or NODE_ENV=production. */
export function isProductionMode(argv: readonly string[], env: NodeJS.ProcessEnv): boolean {
  return argv.includes('--production') || env.NODE_ENV === 'production';
}

type Logger = Pick<Console, 'log' | 'error'>;

/** Loads an optional .env file: a missing file is silent, any other read error is logged. */
export function loadEnvFile(
  file: string,
  { load = (f: string) => process.loadEnvFile(f), logger = console }: { load?: (f: string) => void; logger?: Logger } = {},
): void {
  try {
    load(file);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return;
    logger.error(`Could not read ${file} (continuing without it): ${describeError(err)}`);
  }
}

/** Starts listening; resolves once bound, rejects on 'error' (e.g. EADDRINUSE) instead of crashing. */
export function listen(app: Express, port: number, host: string): Promise<http.Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, host);
    const onError = (err: Error) => {
      server.close();
      reject(err);
    };
    server.once('error', onError);
    server.once('listening', () => {
      server.off('error', onError);
      resolve(server);
    });
  });
}

export interface ShutdownOptions {
  /** Waits for in-progress catalogue operations (createApp().drain). */
  drain: () => Promise<void>;
  timeoutMs?: number;
  exit?: (code: number) => void;
  signals?: NodeJS.Signals[];
  /** Where to listen for signals; tests pass an EventEmitter. */
  target?: Pick<NodeJS.EventEmitter, 'on'>;
  logger?: Logger;
}

type ClosableServer = Pick<http.Server, 'close'> & { closeIdleConnections?: () => void };

export const SHUTDOWN_TIMEOUT_MS = 10_000;

/**
 * On the first signal: stop accepting connections, wait for open requests and queued catalogue
 * writes, then exit(0). Forced exit(1) after `timeoutMs`, or immediately on a second signal.
 */
export function installShutdown(server: ClosableServer, opts: ShutdownOptions): void {
  const {
    drain,
    timeoutMs = SHUTDOWN_TIMEOUT_MS,
    exit = (code: number) => process.exit(code),
    signals = ['SIGINT', 'SIGTERM'],
    target = process,
    logger = console,
  } = opts;
  let shuttingDown = false;

  const onSignal = (signal: string) => {
    if (shuttingDown) {
      logger.log(`${signal} again — exiting now`);
      exit(1);
      return;
    }
    shuttingDown = true;
    logger.log(`${signal} received — finishing in-progress work (up to ${timeoutMs / 1000}s)`);

    const timer = setTimeout(() => {
      logger.error('Shutdown timed out; exiting with work still pending');
      exit(1);
    }, timeoutMs);
    timer.unref?.();

    const closed = new Promise<void>((resolve) => server.close(() => resolve()));
    server.closeIdleConnections?.();
    Promise.all([closed, drain().catch(() => undefined)]).then(() => {
      clearTimeout(timer);
      exit(0);
    });
  };

  for (const signal of signals) target.on(signal, () => onSignal(signal));
}
