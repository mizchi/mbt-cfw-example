import assert from "node:assert/strict";
import { runExample } from "./run.ts";

Deno.test("the Wasm GC example exchanges UTF-8 JSON with its host", async () => {
  const path = new URL(
    "./_build/wasm-gc/release/build/main/main.wasm",
    import.meta.url,
  );
  const module = await WebAssembly.compile(await Deno.readFile(path));
  const logs: string[] = [];
  const payload = { title: "こんにちは 🌙" };
  const response = await runExample(module, async (url, init) => {
    assert.equal(url, "https://jsonplaceholder.typicode.com/todos/1");
    assert.equal(init?.method, "GET");
    return Response.json(payload);
  }, (message) => logs.push(message));

  assert.deepEqual(logs.map((message) => JSON.parse(message)), [payload]);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/plain");
  assert.equal(await response.text(), "Hello, World!");
});
