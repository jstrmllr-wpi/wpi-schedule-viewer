import wasmModule from './imggen_bg.wasm'

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function add(a, b) {
    const ret = wasm.add(a, b);
    return ret;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            const offset = table.grow(4);
            table.set(0, undefined);
            table.set(offset + 0, undefined);
            table.set(offset + 1, null);
            table.set(offset + 2, true);
            table.set(offset + 3, false);
        },
    };
    return {
        __proto__: null,
        "./imggen_bg.js": import0,
    };
}


const wasmInstantiated = await WebAssembly.instantiate(wasmModule, __wbg_get_imports());
const wasmInstance = wasmInstantiated;
const wasm = wasmInstance.exports;
wasm.__wbindgen_start();
