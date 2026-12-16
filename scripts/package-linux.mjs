import { packager } from '@electron/packager';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

const ignored = [
  /^\/src(\/|$)/,
  /^\/server(\/|$)/,
  /^\/shared(\/|$)/,
  /^\/electron(\/|$)/,
  /^\/tests(\/|$)/,
  /^\/e2e(\/|$)/,
  /^\/scripts(\/|$)/,
  /^\/packaging(\/|$)/,
  /^\/docs(\/|$)/,
  /^\/tasks(\/|$)/,
  /^\/output(\/|$)/,
  /^\/dist-linux(\/|$)/,
  /^\/dist-deb(\/|$)/,
  /^\/test-results(\/|$)/,
  /^\/playwright-report(\/|$)/,
  /^\/\.git(\/|$)/,
  /^\/\.opencode(\/|$)/,
  /^\/vite\.config\.ts$/,
  /^\/playwright\.config\.ts$/,
  /^\/tsconfig\.json$/,
  /^\/index\.html$/,
  /^\/Dockerfile$/,
  /^\/Makefile$/,
  /^\/install\.sh$/,
  /^\/runapp\.sh$/,
  /^\/test\.sh$/,
  /^\/README\.md$/,
  /^\/\.dockerignore$/,
  /^\/\.gitignore$/,
];

await rm(path.join(root, 'dist-linux'), { recursive: true, force: true });

const appPaths = await packager({
  dir: root,
  name: 'Typeshi',
  executableName: 'typeshi',
  platform: 'linux',
  arch: 'x64',
  out: path.join(root, 'dist-linux'),
  overwrite: true,
  asar: false,
  prune: true,
  appVersion: pkg.version,
  appCopyright: 'Typeshi',
  icon: path.join(root, 'assets/logo/logo.png'),
  ignore: ignored,
});

for (const appPath of appPaths) {
  console.log(`Packaged Typeshi at ${appPath}`);
}
