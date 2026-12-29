const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

const TAG = 'uwumi-windows-ninja';

const ninjaPath = (projectRoot) => path.join(projectRoot, 'android', '.ninja', 'ninja.exe').replace(/\\/g, '/');

const prepareNinja = (projectRoot) => {
  const output = path.join(projectRoot, 'android', '.ninja', 'ninja.exe');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  execFileSync(process.execPath, [path.join(projectRoot, 'scripts/prepare-windows-ninja.cjs'), output], {
    stdio: 'inherit',
  });
};

const gradleSnippet = (projectRoot) =>
  [
    'subprojects { p ->',
    "  ['com.android.library', 'com.android.application'].each { id ->",
    '    p.pluginManager.withPlugin(id) {',
    '      def cmake = p.android.defaultConfig.externalNativeBuild?.cmake',
    '      if (cmake != null) {',
    `        cmake.arguments '-DCMAKE_MAKE_PROGRAM=${ninjaPath(projectRoot)}'`,
    '      }',
    '    }',
    '  }',
    '}',
  ].join('\n');

// The template's ABI splits leave out x86_64, so an x86_64 emulator installs an arm64 APK whose native
// libraries SoLoader cannot load.
const ensureX86Split = (projectRoot) => {
  const file = path.join(projectRoot, 'android', 'app', 'build.gradle');
  const contents = fs.readFileSync(file, 'utf8');
  const updated = contents.replace(
    "include 'armeabi-v7a', 'arm64-v8a'",
    "include 'x86_64', 'armeabi-v7a', 'arm64-v8a'",
  );
  if (updated !== contents) fs.writeFileSync(file, updated);
};

// expo run:android does not re-run prebuild when android/ already exists.
const ensureGradleHook = (projectRoot) => {
  const file = path.join(projectRoot, 'android', 'build.gradle');
  const contents = fs.readFileSync(file, 'utf8');
  if (contents.includes(TAG)) return;
  fs.writeFileSync(
    file,
    mergeContents({
      tag: TAG,
      src: contents,
      newSrc: gradleSnippet(projectRoot),
      anchor: /^apply plugin: "expo-root-project"$/m,
      offset: 1,
      comment: '//',
    }).contents,
  );
};

module.exports = { TAG, ninjaPath, prepareNinja, gradleSnippet, ensureGradleHook, ensureX86Split };
