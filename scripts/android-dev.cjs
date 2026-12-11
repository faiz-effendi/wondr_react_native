const { spawnSync } = require('node:child_process');

// Expo run:android has no --localhost flag, and its launch URL overrides the app's default.
const result = spawnSync(process.execPath, [require.resolve('expo/bin/cli'), 'run:android', ...process.argv.slice(2)], {
  env: { ...process.env, REACT_NATIVE_PACKAGER_HOSTNAME: '127.0.0.1' },
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
