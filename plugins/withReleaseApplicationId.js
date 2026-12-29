const { withAppBuildGradle } = require('@expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

// Release builds install under an application id of their own, so they sit beside uwumi's official app (signed with
// another key, they couldn't update it). Debug builds and the code's namespace keep `android.package`.
const TAG = 'uwumi-release-application-id';

const releaseApplicationIdGradle = (contents, applicationId) =>
  mergeContents({
    tag: TAG,
    src: contents,
    newSrc: [
      'androidComponents {',
      "  onVariants(selector().withBuildType('release')) { variant ->",
      `    variant.applicationId.set('${applicationId}')`,
      '  }',
      '}',
    ].join('\n'),
    anchor: /^\/\/ Apply static values from `gradle\.properties`/m,
    offset: 0,
    comment: '//',
  }).contents;

const withReleaseApplicationId = (config, { applicationId } = {}) => {
  if (!applicationId) throw new Error('withReleaseApplicationId: pass { applicationId }');
  return withAppBuildGradle(config, (config) => {
    config.modResults.contents = releaseApplicationIdGradle(config.modResults.contents, applicationId);
    return config;
  });
};

module.exports = withReleaseApplicationId;
module.exports.releaseApplicationIdGradle = releaseApplicationIdGradle;
