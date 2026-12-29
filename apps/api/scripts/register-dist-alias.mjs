import * as nodeModule from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const distRootUrl = pathToFileURL(
  path.resolve(import.meta.dirname, '..', 'dist') + path.sep,
).href;

if (typeof nodeModule.registerHooks === 'function') {
  nodeModule.registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('@/')) {
        const resolvedUrl = new URL(specifier.slice(2), distRootUrl).href;
        return nextResolve(resolvedUrl, context);
      }
      return nextResolve(specifier, context);
    },
  });
} else {
  const hookSource = `
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const resolvedUrl = new URL(specifier.slice(2), ${JSON.stringify(distRootUrl)}).href;
    return nextResolve(resolvedUrl, context);
  }
  return nextResolve(specifier, context);
}
`;
  nodeModule.register(
    `data:text/javascript;base64,${Buffer.from(hookSource).toString('base64')}`,
  );
}
