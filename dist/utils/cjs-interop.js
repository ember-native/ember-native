// Resolves a CommonJS module's real `module.exports` value from an
// `import * as ns from '...'` namespace, across both bundlers Vite has used:
//
//  - Vite <= 7 (Rollup + @rollup/plugin-commonjs) wraps some UMD/CJS files
//    in its lazy "withRequireFunction" mode, where the namespace only
//    exposes a `__require()` accessor instead of a static `default`.
//  - Vite >= 8 (Rolldown) handles CommonJS natively - there is no
//    `__require` export at all, and `default` is the real `module.exports`.
//
// Importing `{ __require }` by name instead only works on the former; on
// Rolldown the binding is `undefined` and calling it throws while the
// vendor chunk evaluates, crashing the app at startup.
export default function resolveCjsInterop(ns) {
  if (typeof ns.__require === 'function') return ns.__require();
  if (ns.default !== undefined) return ns.default;
  return ns;
}
