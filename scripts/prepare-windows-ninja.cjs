// CMake's object paths for native modules go past MAX_PATH on Windows. ninja 1.10 (bundled with the SDK's
// CMake 3.22) cannot create or stat those files; 1.12 can. Cache a copy under android/.ninja.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const output = process.argv[2];
if (!output) throw new Error('Usage: node scripts/prepare-windows-ninja.cjs <output>');

const versionOf = (exe) => {
  try {
    return execFileSync(exe, ['--version'], { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
};

const cached = versionOf(output);
if (cached && parseInt(cached, 10) >= 11) {
  console.log(`Using cached ninja ${cached}`);
  process.exit(0);
}

const NINJA_URL = 'https://github.com/ninja-build/ninja/releases/download/v1.12.1/ninja-win.zip';
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'uwumi-ninja-'));
try {
  const zip = path.join(temp, 'ninja-win.zip');
  execFileSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      `Invoke-WebRequest -Uri '${NINJA_URL}' -OutFile '${zip}' -UseBasicParsing; Expand-Archive -Force -LiteralPath '${zip}' -DestinationPath '${temp}'`,
    ],
    { stdio: 'inherit' },
  );
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.copyFileSync(path.join(temp, 'ninja.exe'), output);
  console.log(`Prepared ninja ${versionOf(output)}`);
} catch (error) {
  console.warn(`Couldn't download ninja 1.12 (${error.message}); falling back to the SDK copy`);
  const sdk =
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
  const cmakeRoot = path.join(sdk, 'cmake');
  const cmakeVersion = fs
    .readdirSync(cmakeRoot)
    .filter((name) => /^\d/.test(name))
    .sort((a, b) => parseFloat(b) - parseFloat(a))[0];
  if (!cmakeVersion) throw new Error(`No CMake installation found in ${cmakeRoot}`);
  const source = path.join(cmakeRoot, cmakeVersion, 'bin', 'ninja.exe');
  const kits = 'C:\\Program Files (x86)\\Windows Kits\\10\\bin';
  const mt = fs
    .readdirSync(kits)
    .map((v) => path.join(kits, v, 'x64', 'mt.exe'))
    .find((candidate) => fs.existsSync(candidate));
  if (!mt) throw new Error('mt.exe (Windows SDK) is needed for the SDK ninja fallback');
  const manifest = path.join(temp, 'longpath.manifest');
  fs.writeFileSync(
    manifest,
    [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">',
      '  <application xmlns="urn:schemas-microsoft-com:asm.v3">',
      '    <windowsSettings>',
      '      <longPathAware xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">true</longPathAware>',
      '    </windowsSettings>',
      '  </application>',
      '</assembly>',
    ].join('\n'),
  );
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.copyFileSync(source, output);
  execFileSync(mt, ['-manifest', manifest, '-outputresource:' + output + ';#1'], { stdio: 'inherit' });
  console.log(`Fell back to SDK ninja ${versionOf(output)} with long paths enabled`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
