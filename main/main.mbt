///|
extern "wasm" fn load8_ffi(pos : Int32) -> Int32 =
  #|(func (param $pos i32) (result i32) (i32.load8_u (local.get $pos)))

///|
extern "wasm" fn store8_ffi(pos : Int32, value : Int32) =
  #|(func (param $pos i32) (param $value i32) (i32.store8 (local.get $pos) (local.get $value)))

///|
fn store_bytes(bytes : Bytes) -> Unit {
  for i, byte in bytes {
    store8_ffi(i, byte.to_int())
  }
}

///|
pub fn read_buffer(len : Int32) -> Bytes {
  Bytes::makei(len, fn(i) { load8_ffi(i).to_byte() })
}

///|
pub fn encode_string(s : String) -> Bytes {
  @utf8.encode(s)
}

///|
pub fn decode_string(bytes : Bytes) -> String {
  @utf8.decode_lossy(bytes[:], ignore_bom=true)
}

///|
fn js_fetch(len : Int32) -> Int32 = "js" "fetch"

///|
fn fetch(url : String, init : Json) -> Json raise @json.ParseError {
  let request : Json = { "url": Json::string(url), "init": init }
  let bytes = encode_string(request.stringify())
  store_bytes(bytes)
  let response = read_buffer(js_fetch(bytes.length()))
  @json.parse(decode_string(response))
}

///|
#export_name("run")
pub fn run() -> Unit raise @json.ParseError {
  let response = fetch("https://jsonplaceholder.typicode.com/todos/1", {
    "method": "GET",
    "headers": { "Content-Type": "application/json" },
  })
  println(response.stringify())
}

///|
#export_name("handle")
pub fn handle() -> Int32 {
  let response : Json = {
    "body": "Hello, World!",
    "init": {
      "status": 200,
      "statusText": "OK",
      "headers": { "Content-Type": "text/plain" },
    },
  }
  let bytes = encode_string(response.stringify())
  store_bytes(bytes)
  bytes.length()
}
