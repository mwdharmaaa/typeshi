import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { LaunchArgError, parseLaunchArgs } from '../electron/lib/launch-args.ts';

test('workspace and port flags parse in long, short, and equals forms', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'typeshi-args-'));

  const space = parseLaunchArgs(['electron', '.', '--workspace', dir, '--port', '0'], {
    cwd: dir,
    ignorePaths: ['.'],
  });
  assert.deepEqual(space, { help: false, version: false, workspace: dir, port: 0 });

  const short = parseLaunchArgs(['electron', '-w', dir, '-p', '8795'], { cwd: dir });
  assert.equal(short.workspace, dir);
  assert.equal(short.port, 8795);

  const equals = parseLaunchArgs(['electron', `--workspace=${dir}`, '--port=65535'], { cwd: dir });
  assert.equal(equals.workspace, dir);
  assert.equal(equals.port, 65535);
});

test('positional directories are accepted while the app path is ignored', async () => {
  const parent = await mkdtemp(path.join(tmpdir(), 'typeshi-args-'));
  const target = path.join(parent, 'workspace');
  const { mkdir } = await import('node:fs/promises');
  await mkdir(target);

  const result = parseLaunchArgs(['electron', '.', target], { cwd: parent, ignorePaths: ['.'] });
  assert.equal(result.workspace, target);

  const ignored = parseLaunchArgs(['electron', '.'], { cwd: parent, ignorePaths: ['.'] });
  assert.equal(ignored.workspace, null);
});

test('help and version flags are recognized alongside ignored Chromium switches', () => {
  assert.equal(parseLaunchArgs(['electron', '--no-sandbox', '--help']).help, true);
  assert.equal(parseLaunchArgs(['electron', '-v', '--inspect=9229']).version, true);
  assert.equal(parseLaunchArgs(['electron', '--enable-logging']).help, false);
});

test('malformed workspace and port flags fail with actionable errors', () => {
  assert.throws(() => parseLaunchArgs(['electron', '--workspace']), LaunchArgError);
  assert.throws(() => parseLaunchArgs(['electron', '--workspace=']), /Missing path/);
  assert.throws(() => parseLaunchArgs(['electron', '--port']), /Missing port/);
  assert.throws(() => parseLaunchArgs(['electron', '--port', 'abc']), /Invalid port/);
  assert.throws(() => parseLaunchArgs(['electron', '--port=65536']), /between 0 and 65535/);
});
