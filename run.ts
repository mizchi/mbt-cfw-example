const wasmPath = new URL(
  "./_build/wasm-gc/release/build/main/main.wasm",
  import.meta.url,
);

type ExampleExports = {
  memory: WebAssembly.Memory;
  run: () => void;
  handle: () => number;
};

const { promising, Suspending } = WebAssembly as typeof WebAssembly & {
  promising: (run: () => void) => () => Promise<void>;
  Suspending: new (
    fetch: (length: number) => Promise<number>,
  ) => WebAssembly.ImportValue;
};

export async function runExample(
  module: WebAssembly.Module,
  fetchRequest: typeof fetch = fetch,
  print: (message: string) => void = console.log,
): Promise<Response> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const characters: number[] = [];
  let memory: WebAssembly.Memory;

  function flush() {
    if (characters.length > 0) {
      print(
        new TextDecoder("utf-16le").decode(new Uint16Array(characters)),
      );
      characters.length = 0;
    }
  }

  const instance = new WebAssembly.Instance(module, {
    js: {
      fetch: new Suspending(async (length: number) => {
        const request = JSON.parse(
          decoder.decode(new Uint8Array(memory.buffer, 0, length)),
        );
        const response = await fetchRequest(request.url, request.init);
        const bytes = encoder.encode(JSON.stringify(await response.json()));
        const extraPages = Math.ceil(
          (bytes.length - memory.buffer.byteLength) / 65536,
        );
        if (extraPages > 0) memory.grow(extraPages);
        new Uint8Array(memory.buffer).set(bytes);
        return bytes.length;
      }),
    },
    spectest: {
      print_char: (character: number) => {
        if (character === 10) flush();
        else if (character !== 13) characters.push(character);
      },
    },
  });
  const exports = instance.exports as ExampleExports;
  memory = exports.memory;

  await promising(exports.run)();
  flush();

  const length = exports.handle();
  const response = JSON.parse(
    decoder.decode(new Uint8Array(memory.buffer, 0, length)),
  );
  return new Response(response.body, response.init);
}

if (import.meta.main) {
  const module = await WebAssembly.compile(await Deno.readFile(wasmPath));
  console.log(await runExample(module));
}
