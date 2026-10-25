import * as esbuild from "esbuild";
import * as fs from "node:fs";
import { execSync } from "node:child_process";

try {
    execSync("cd src/imggen && wasm-pack build --target deno && cd ../../", {
        encoding: "utf-8"
    })

    fs.rmSync("src/imggen/pkg/.gitignore");
    fs.writeFileSync("src/imggen/pkg/imggen.js", fs.readFileSync("src/imggen/pkg/imggen.js", {encoding: "utf8"})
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