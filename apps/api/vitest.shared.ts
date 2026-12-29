import path from 'node:path';
import swc from 'unplugin-swc';

export const apiResolveAlias = {
  '@': path.resolve(import.meta.dirname, 'src'),
};

// SWC is required so TypeScript decorator metadata (emitDecoratorMetadata)
// is emitted for NestJS dependency injection; esbuild does not support it.
export const swcPlugin = swc.vite({
  module: { type: 'es6' },
  jsc: {
    target: 'es2022',
    parser: { syntax: 'typescript', decorators: true },
    transform: { legacyDecorator: true, decoratorMetadata: true },
  },
});
