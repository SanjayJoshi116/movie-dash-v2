// Coverage for server/bootstrap.ts (the entry-point helpers server.ts uses): strict port parsing,
// optional .env loading, listen() turning EADDRINUSE into a rejection, and graceful shutdown.
// Everything is injected, so no child processes, real signals or process.exit.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import type http from 'node:http';
import type { AddressInfo } from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import {
  ConfigError, DEFAULT_PORT, installShutdown, listen, loadEnvFile, parseAllowedHosts, parsePort, parseRateLimit, resolveAllowedHosts,
  resolveCsvPath,
} from '../bootstrap';
import { deferred, errnoError as errno, sleep as tick } from './helpers';

function captureLogger() {
  const lines: string[] = [];
  const logger = { log: (...a: unknown[]) => { lines.push(a.join(' ')); }, error: (...a: unknown[]) => { lines.push(a.join(' ')); } };
  return { lines, logger };
}

describe('parsePort', () => {
  it('defaults when unset or blank', () => {
    assert.equal(parsePort(undefined), DEFAULT_PORT);
    assert.equal(parsePort('  '), DEFAULT_PORT);
  });

  it('accepts plain port numbers', () => {
    assert.equal(parsePort('8080'), 8080);
    assert.equal(parsePort(' 3001 '), 3001);
    assert.equal(parsePort('65535'), 65535);
  });

  for (const bad of ['abc', '5000abc', '0', '70000', '-1', '50.5', '0x1F']) {
    it(`rejects ${JSON.stringify(bad)} with a message naming the value`, () => {
      assert.throws(() => parsePort(bad), (err: unknown) => err instanceof ConfigError && err.message.includes(`"${bad}"`));
    });
  }
});

describe('parseRateLimit', () => {
  it('leaves the default when unset or blank', () => {
    assert.equal(parseRateLimit(undefined), undefined);
    assert.equal(parseRateLimit(' '), undefined);
  });

  it('accepts a whole number of requests per minute', () => {
    assert.equal(parseRateLimit('10000'), 10000);
    assert.equal(parseRateLimit(' 1 '), 1);
  });

  for (const bad of ['0', '-5', '2.5', 'many', '1e3', '99999999999999999999']) {
    it(`rejects ${JSON.stringify(bad)} with a message naming the value`, () => {
      assert.throws(() => parseRateLimit(bad), (err: unknown) => err instanceof ConfigError && err.message.includes(`"${bad}"`));
    });
  }
});

describe('resolveCsvPath', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'movie-dash-csvpath-'));
  fs.mkdirSync(path.join(cwd, 'data'));
  fs.writeFileSync(path.join(cwd, 'data', 'movies.csv'), 'Movie ID\n', 'utf8');
  const isConfigError = (...parts: string[]) => (err: unknown) =>
    err instanceof ConfigError && parts.every((p) => err.message.includes(p));

  it('unset, blank or whitespace: src/movies.csv under the working directory, unchecked', () => {
    const neverStat = () => { throw new Error('the default path must not be checked'); };
    for (const raw of [undefined, '', '   ']) {
      assert.equal(resolveCsvPath(raw, cwd, neverStat), path.join(cwd, 'src', 'movies.csv'));
    }
  });

  it('a relative path is resolved against the working directory', () => {
    assert.equal(resolveCsvPath(' data/movies.csv ', cwd), path.join(cwd, 'data', 'movies.csv'));
  });

  it('an absolute path is used as given', () => {
    const file = path.join(cwd, 'data', 'movies.csv');
    assert.equal(resolveCsvPath(file, path.join(cwd, 'elsewhere')), file);
  });

  it('a file that does not exist yet is accepted when its folder exists', () => {
    assert.equal(resolveCsvPath('data/new.csv', cwd), path.join(cwd, 'data', 'new.csv'));
  });

  it('a directory is a ConfigError naming the value', () => {
    assert.throws(() => resolveCsvPath('data', cwd), isConfigError('"data"', 'is a directory'));
  });

  it('a missing folder is a ConfigError naming the folder', () => {
    assert.throws(() => resolveCsvPath('nope/movies.csv', cwd), isConfigError(path.join(cwd, 'nope'), 'does not exist'));
  });

  it('a folder that is really a file is a ConfigError, on the real file system', () => {
    assert.throws(() => resolveCsvPath('data/movies.csv/x.csv', cwd), isConfigError(path.join(cwd, 'data', 'movies.csv'), 'not a folder'));
  });

  it('a folder that is really a file is a ConfigError whether stat says ENOENT (Windows) or ENOTDIR (POSIX)', () => {
    for (const code of ['ENOENT', 'ENOTDIR']) {
      assert.throws(() => resolveCsvPath('data/movies.csv/x.csv', cwd, (p) => {
        if (p.endsWith('x.csv')) throw errno(code);
        return { isDirectory: () => false };
      }), isConfigError('not a folder'), code);
    }
  });

  it('a missing folder under ENOTDIR is reported as missing', () => {
    assert.throws(() => resolveCsvPath('nope/movies.csv', cwd, () => { throw errno('ENOTDIR'); }), isConfigError('does not exist'));
  });

  it('messages quote the trimmed value', () => {
    assert.throws(() => resolveCsvPath('  data  ', cwd), (err: unknown) =>
      err instanceof ConfigError && err.message.includes('"data"') && !err.message.includes('"  data  "'));
  });

  it('another stat error is left for the catalogue load to report', () => {
    const denied = () => { throw errno('EACCES'); };
    assert.equal(resolveCsvPath('locked/movies.csv', cwd, denied), path.join(cwd, 'locked', 'movies.csv'));
  });

  it('a Windows drive path keeps its drive', { skip: process.platform !== 'win32' }, () => {
    const ok = () => ({ isDirectory: () => false });
    assert.equal(resolveCsvPath('C:\\Data\\movies.csv', cwd, ok), 'C:\\Data\\movies.csv');
  });
});

describe('parseAllowedHosts', () => {
  it('splits, trims, lower-cases and drops ports and blanks', () => {
    assert.deepEqual(parseAllowedHosts(' Media-PC:5000 , 192.168.1.20,, fe80::1 '), ['media-pc', '192.168.1.20', '[fe80::1]']);
    assert.deepEqual(parseAllowedHosts(undefined), []);
    assert.deepEqual(parseAllowedHosts(' '), []);
  });
});

describe('resolveAllowedHosts', () => {
  it('loopback listen: the local names plus the listen address', () => {
    assert.deepEqual([...(resolveAllowedHosts('127.0.0.1', []) ?? [])].sort(), ['127.0.0.1', '[::1]', 'localhost']);
    assert.ok(resolveAllowedHosts('192.168.1.20', [])?.has('192.168.1.20'));
    assert.ok(resolveAllowedHosts('::1', [])?.has('[::1]'));
  });

  it('wildcard listen without extra names turns the check off', () => {
    assert.equal(resolveAllowedHosts('0.0.0.0', []), null);
    assert.equal(resolveAllowedHosts('::', []), null);
  });

  it('wildcard listen with extra names allows those and the local names, not the wildcard', () => {
    const set = resolveAllowedHosts('0.0.0.0', ['media-pc']);
    assert.deepEqual([...(set ?? [])].sort(), ['127.0.0.1', '[::1]', 'localhost', 'media-pc']);
  });
});

describe('loadEnvFile', () => {
  it('is silent when the file does not exist', () => {
    const { lines, logger } = captureLogger();
    loadEnvFile('.env', { load: () => { throw errno('ENOENT'); }, logger });
    assert.deepEqual(lines, []);
  });

  it('logs and continues when the file exists but cannot be read', () => {
    const { lines, logger } = captureLogger();
    assert.doesNotThrow(() => loadEnvFile('.env', { load: () => { throw errno('EACCES'); }, logger }));
    assert.equal(lines.length, 1);
    assert.match(lines[0], /Could not read \.env.*EACCES/);
  });

  it('loads the file when readable', () => {
    let loaded = '';
    loadEnvFile('x/.env', { load: (f) => { loaded = f; } });
    assert.equal(loaded, 'x/.env');
  });
});

describe('listen', () => {
  it('binds to the requested host', async () => {
    const server = await listen(express(), 0, '127.0.0.1');
    try {
      assert.equal((server.address() as AddressInfo).address, '127.0.0.1');
    } finally {
      await new Promise<void>((r) => server.close(() => r()));
    }
  });

  it('rejects with EADDRINUSE when the port is already held', async () => {
    const holder = await listen(express(), 0, '127.0.0.1');
    const { port } = holder.address() as AddressInfo;
    try {
      await assert.rejects(listen(express(), port, '127.0.0.1'), (err: NodeJS.ErrnoException) => err.code === 'EADDRINUSE');
    } finally {
      await new Promise<void>((r) => holder.close(() => r()));
    }
  });
});

describe('installShutdown', () => {
  function fakeServer() {
    let closeCb: (() => void) | undefined;
    const server = {
      closed: false,
      idleClosed: false,
      close(cb?: () => void) { this.closed = true; closeCb = cb; return this as unknown as http.Server; },
      closeIdleConnections() { this.idleClosed = true; },
      finishClose: () => closeCb?.(),
    };
    return server;
  }

  function setup(timeoutMs = 1000) {
    const server = fakeServer();
    const work = deferred();
    const target = new EventEmitter();
    const exits: number[] = [];
    const { logger } = captureLogger();
    installShutdown(server, { drain: () => work.promise, timeoutMs, exit: (c) => { exits.push(c); }, target, logger });
    return { server, work, target, exits };
  }

  it('stops accepting, waits for queued work and open requests, then exits 0', async () => {
    const { server, work, target, exits } = setup();
    target.emit('SIGTERM');
    assert.equal(server.closed, true);
    assert.equal(server.idleClosed, true);
    server.finishClose();
    await tick();
    assert.deepEqual(exits, [], 'must not exit while drain is pending');
    work.resolve();
    await tick();
    assert.deepEqual(exits, [0]);
  });

  it('drain finishing first still waits for the server to close, then exits 0', async () => {
    const { server, work, target, exits } = setup();
    target.emit('SIGTERM');
    work.resolve();
    await tick();
    assert.deepEqual(exits, [], 'must not exit while open requests are still closing');
    server.finishClose();
    await tick();
    assert.deepEqual(exits, [0]);
  });

  it('exits 1 after the timeout if work is still pending', async () => {
    const { target, exits } = setup(30);
    target.emit('SIGINT');
    await tick(80);
    assert.deepEqual(exits, [1]);
  });

  it('a second signal exits 1 immediately', async () => {
    const { target, exits } = setup();
    target.emit('SIGINT');
    target.emit('SIGINT');
    assert.deepEqual(exits, [1]);
  });
});
