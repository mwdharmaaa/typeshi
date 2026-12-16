import installer from 'electron-installer-debian';
import { mkdir, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const src = path.join(root, 'dist-linux', 'Typeshi-linux-x64');
const dest = path.join(root, 'output', 'deb');

try {
  const entries = await readdir(src);
  if (!entries.includes('typeshi')) throw new Error('missing typeshi binary');
} catch {
  throw new Error(`Packaged app not found at ${src}. Run npm run package:linux first.`);
}

await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });

const icon = {
  '16x16': path.join(root, 'assets/logo/logo-16.png'),
  '32x32': path.join(root, 'assets/logo/logo-32.png'),
  '48x48': path.join(root, 'assets/logo/logo-48.png'),
  '64x64': path.join(root, 'assets/logo/logo-64.png'),
  '128x128': path.join(root, 'assets/logo/logo-128.png'),
  '256x256': path.join(root, 'assets/logo/logo-256.png'),
  '512x512': path.join(root, 'assets/logo/logo.png'),
};

const result = await installer({
  src,
  dest,
  arch: 'amd64',
  icon,
  categories: ['Development', 'Utility'],
  lintianOverrides: ['changelog-file-missing-in-native-package', 'no-manual-page'],
  name: 'typeshi',
  productName: 'Typeshi',
  genericName: 'Typing Studio',
  description: pkg.description,
  productDescription:
    'Typeshi is a local typing studio for developers. Stream code from an AI agent, retype it character by character, and practice in a real terminal workspace.',
  version: pkg.version,
  section: 'devel',
  priority: 'optional',
  maintainer: 'mwdharmaaa <mwdharmaaa@users.noreply.github.com>',
  bin: 'typeshi',
  depends: [
    'libgtk-3-0',
    'libnotify4',
    'libnss3',
    'libxss1',
    'libxtst6',
    'xdg-utils',
    'libatspi2.0-0',
    'libuuid1',
    'libsecret-1-0',
    'libgbm1',
  ],
  scripts: {
    postinst: path.join(root, 'packaging', 'postinst.sh'),
    postrm: path.join(root, 'packaging', 'postrm.sh'),
  },
});

console.log(`Debian package ready in ${result.dest}`);
