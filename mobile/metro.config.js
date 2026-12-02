const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const exclusionModule = require('metro-config/private/defaults/exclusionList');
const exclusionList = exclusionModule.default ?? exclusionModule;

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    // Native build output has tens of thousands of files that JavaScript never
    // imports. Watching them makes Metro's start-up time out on slower PCs.
    blockList: exclusionList([
      /android\/\.gradle\/.*/,
      /android\/build\/.*/,
      /android\/app\/build\/.*/,
      /android\/app\/\.cxx\/.*/,
      /ios\/Pods\/.*/,
      /ios\/build\/.*/,
    ]),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
