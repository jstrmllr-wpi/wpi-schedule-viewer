import * as esbuild from "esbuild";
import * as fs from "node:fs";
import { execSync } from "node:child_process";

try {
    execSync("cd src/imggen && wasm-pack build --target deno && cd ../../", {
        encoding: "utf-8"
    })

    fs.copyFileSync("src/imggen/pkg/imggen_bg.wasm", "src/server/imggen/imggen_bg.wasm")
    fs.copyFileSync("src/imggen/pkg/imggen_bg.wasm.d.ts", "src/server/imggen/imggen_bg.wasm.d.ts")
    fs.copyFileSync("src/imggen/pkg/imggen_bg.js", "src/server/imggen/imggen_bg.js")
    fs.copyFileSync("src/imggen/pkg/imggen.d.ts", "src/server/imggen/imggen.d.ts")
    fs.writeFileSync("src/server/imggen/imggen.js", fs.readFileSync("src/imggen/pkg/imggen.js", {encoding: "utf8"})
        .replace("const wasmUrl = new URL('imggen_bg.wasm', import.meta.url);", "")
        .replace("/* @ts-self-types=\"./imggen.d.ts\" */", "import wasmModule from './imggen_bg.wasm'")
        .replace("instantiateStreaming(fetch(wasmUrl)", "instantiate(wasmModule")
        .replace("const wasmInstance = wasmInstantiated.instance;", "const wasmInstance = wasmInstantiated;"));
} catch {
    console.log("Compiling Rust failed, will use existing build")
}

await esbuild.build({
    entryPoints: ["src/client/index.tsx"],
    alias: {
        "react": "preact/compat",
        "react-dom/test-utils": "preact/test-utils",
        "react-dom": "preact/compat",
        "react/jsx-runtime": "preact/jsx-runtime"
    },
    jsx: "automatic",
    jsxFactory: 'h',
    jsxFragment: 'Fragment',
    bundle: true,
    minify: true,
    sourcemap: true,
    outfile: 'static/index.js',
    format: "esm"
});

// Workers handles compiling the server

// await esbuild.build({
//     entryPoints: ["src/server/index.ts"],
//     platform: "node",
//     bundle: true,
//     minify: true,
//     sourcemap: true,
//     external: ["express", "mongoose", "fs", "dotenv", "busboy", "xlsx", "stream", "node-fetch", "cookie-session", "ical-generator"],
//     format: "esm",
//     outdir: "src/server"
// });