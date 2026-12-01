import wasm from "../_build/wasm-gc/release/build/main/main.wasm";

const instance = new WebAssembly.Instance(wasm, {
  js: {
    fetch: () => {
      throw new Error("The Worker only uses the handle export");
    },
  },
  spectest: { print_char: () => {} },
});

const { memory, handle } = instance.exports as {
  memory: WebAssembly.Memory;
  handle: () => number;
};
const decoder = new TextDecoder();

export default {
  fetch() {
    const length = handle();
    const response = JSON.parse(
      decoder.decode(new Uint8Array(memory.buffer, 0, length)),
    );
    return new Response(response.body, response.init);
  },
};
