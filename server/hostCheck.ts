import type { Request, Response, NextFunction, RequestHandler } from 'express';

/** Names a loopback server is always reached by, on any port. */
export const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1', '[::1]'] as const;

/**
 * The host part of a `Host` header or a configured name, normalised for comparison: lower-case,
 * port and trailing dot dropped, IPv6 in brackets (`::1` and `[::1]:5000` both give `[::1]`).
 */
export function hostnameOf(value: string): string {
  const v = value.trim().toLowerCase();
  if (v.startsWith('[')) {
    const end = v.indexOf(']');
    return end === -1 ? v : v.slice(0, end + 1);
  }
  // More than one colon and no brackets: a bare IPv6 address, which can't carry a port.
  if (v.indexOf(':') !== v.lastIndexOf(':')) return `[${v}]`;
  return v.replace(/:\d*$/, '').replace(/\.$/, '');
}

/**
 * DNS-rebinding guard: refuse any request whose raw `Host` header names a host outside `allowed`
 * (normalised with hostnameOf). A rebinding page reaches 127.0.0.1 under its own name, so the name
 * is what gives it away; same-origin, it never meets a CORS check. Reads the raw header, never
 * `req.hostname`, which honours `trust proxy` and so a client-supplied X-Forwarded-Host.
 */
export function hostCheck(allowed: ReadonlySet<string>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.host;
    if (header && allowed.has(hostnameOf(header))) {
      next();
      return;
    }
    // Plain text: this isn't an API answer, and it may be a page navigation.
    res.status(421).type('text/plain').send('Misdirected Request: this server does not answer to that host name.');
  };
}
