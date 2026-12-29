// Route TypeScript 6 compiler API strictly to eslint-config-next and typescript-eslint
// so @eirady/web can run native TypeScript 7.1+ for tsc and Next.js 16 builds.
const TS6_SPEC = 'npm:@typescript/typescript6@^6.0.2';

function readPackage(pkg) {
  if (
    pkg.name === 'eslint-config-next' ||
    pkg.name === 'typescript-eslint' ||
    (typeof pkg.name === 'string' && pkg.name.startsWith('@typescript-eslint/'))
  ) {
    if (pkg.peerDependencies && pkg.peerDependencies.typescript) {
      delete pkg.peerDependencies.typescript;
      pkg.dependencies = pkg.dependencies || {};
      pkg.dependencies.typescript = TS6_SPEC;
    }
  }
  return pkg;
}

module.exports = {
  hooks: {
    readPackage,
  },
};
