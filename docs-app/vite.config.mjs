import { classicEmberSupport, ember, extensions } from "@embroider/vite";

import { babel } from "@rollup/plugin-babel";
import { hmr } from "ember-vite-hmr";
import { kolay } from "kolay/vite";
// rollup-plugin-astroturf mjs has wrong import specifiers...
import { createRequire } from "module";
import { defineConfig } from "vite";
const require = createRequire(import.meta.url);
const astroturf = require("rollup-plugin-astroturf");

export default defineConfig((/* { mode } */) => {
  return {
    base: process.env.DOCS_URL ? "/ember-native/" + process.env.DOCS_URL + "/" : "",
    build: {
      target: ["esnext"],
    },
    css: {
      postcss: "./config/postcss.config.mjs",
    },
    resolve: {
      extensions,
      dedupe: ["ember-primitives"],
      alias: [
        // ember-repl 7 (pulled in by kolay 4) still imports the template
        // compiler from its pre-Ember-7 location. Its 8.x line fixes this but
        // ships no addon main, which the classic ember-cli compat prebuild
        // requires, so point the old path at Ember 7's instead.
        {
          find: /^ember-source\/dist\/ember-template-compiler(\.js)?$/,
          replacement: "ember-source/ember-template-compiler/index.js",
        },
      ],
    },
    plugins: [
      classicEmberSupport(),
      ember(),
      hmr(),
      kolay({
        src: "public/docs",
        packages: ["ember-native"],
      }),
      babel({
        babelHelpers: "runtime",
        extensions,
      }),
      astroturf({
        include: /\.(gts|gjs)/i,
      }),
    ],
    optimizeDeps: {
      // a wasm-providing dependency
      exclude: ["content-tag"],
      // for top-level-await, etc
      esbuildOptions: {
        target: "esnext",
      },
    },
  };
});
