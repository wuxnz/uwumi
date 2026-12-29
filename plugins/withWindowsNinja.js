const { withDangerousMod, withProjectBuildGradle } = require('@expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');
const { TAG, prepareNinja, gradleSnippet } = require('../scripts/windowsNinja.cjs');

// CMake's object paths for native modules go past MAX_PATH on Windows. CMake 3.22's ninja has no long-path
// manifest, so configure every native module to use a copy that has one.
module.exports = (config) => {
  if (process.platform !== 'win32') return config;

  config = withDangerousMod(config, [
    'android',
    (config) => {
      prepareNinja(config.modRequest.projectRoot);
      return config;
    },
  ]);

  return withProjectBuildGradle(config, (config) => {
    config.modResults.contents = mergeContents({
      tag: TAG,
      src: config.modResults.contents,
      newSrc: gradleSnippet(config.modRequest.projectRoot),
      anchor: /^apply plugin: "expo-root-project"$/m,
      offset: 1,
      comment: '//',
    }).contents;
    return config;
  });
};
