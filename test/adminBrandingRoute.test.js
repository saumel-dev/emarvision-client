import test from "node:test";
import assert from "node:assert/strict";
import { File } from "node:buffer";
import { GET, PUT, DELETE } from "../src/app/api/admin/branding/route.js";

const url = "http://localhost/api/admin/branding";
const validPng = Buffer.from([137,80,78,71,13,10,26,10,0,0]);
function setup(authResult={session:{user:{id:"actor-1",role:"admin"}}}) {
  process.env.CLOUDINARY_CLOUD_NAME = "test";
  process.env.CLOUDINARY_API_KEY = "test-key";
  process.env.CLOUDINARY_API_SECRET = "test-secret";
  globalThis.__brandingMock = {record:null,dbError:null,updates:[],audit:[],invalidations:[],connectCalls:0};
  globalThis.__adminProductMock = {authResult};
  globalThis.fetch = async (target, options) => {
    assert.match(String(target), /res\.cloudinary\.com|api\.cloudinary\.com/);
    assert.equal(options.method,"POST");
    assert.equal(options.body.get("folder"),"emarvision/branding");
    return Response.json({secure_url:"https://res.cloudinary.com/test/image/upload/brand.png"});
  };
}
function uploadRequest({theme="dark",bytes=validPng,type="image/png",extra={}}={}) {
  const form = new FormData(); form.set("theme",theme); form.set("file",new File([bytes],"logo.png",{type}));
  for (const [key,value] of Object.entries(extra)) form.set(key,value);
  return new Request(url,{method:"PUT",body:form});
}

test("branding API returns 401 for anonymous and 403 for non-admin", async()=>{
  setup({error:Response.json({}, {status:401})}); assert.equal((await PUT(uploadRequest())).status,401);
  setup({error:Response.json({}, {status:403})}); assert.equal((await PUT(uploadRequest())).status,403);
  assert.equal(globalThis.__brandingMock.connectCalls,0);
});

test("branding API rejects bad signatures, SVG and files larger than 2 MB before upload", async()=>{
  setup();
  for(const input of [
    {bytes:Buffer.from("not png")},
    {bytes:Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/ >"),type:"image/svg+xml"},
    {bytes:Buffer.alloc(2*1024*1024+1)},
  ]) {
    const response=await PUT(uploadRequest(input)); assert.equal(response.status,400); assert.equal(globalThis.__brandingMock.updates.length,0);
  }
});

test("branding API ignores caller URL fields and persists only Cloudinary's uploaded URL", async()=>{
  setup(); const response=await PUT(uploadRequest({extra:{url:"https://evil.example/logo.png",darkLogo:"https://evil.example/x"}}));
  assert.equal(response.status,200); assert.equal((await response.json()).url,"https://res.cloudinary.com/test/image/upload/brand.png");
  assert.equal(globalThis.__brandingMock.updates[0].update.$set.darkLogo,"https://res.cloudinary.com/test/image/upload/brand.png");
});

test("reset and database failures return default logos; successful mutations audit and invalidate cache", async()=>{
  setup();
  const reset=await DELETE(new Request(`${url}?theme=dark`,{method:"DELETE"})); assert.equal(reset.status,200);
  assert.equal((await reset.json()).url,"/assets/logo.svg");
  assert.equal(globalThis.__brandingMock.audit[0].action,"branding_logo_reset");
  assert.equal(globalThis.__brandingMock.invalidations[0].tag,"site-branding");

  globalThis.__brandingMock.dbError=new Error("db offline");
  const fallback=await GET(); assert.equal(fallback.status,200);
  assert.deepEqual(await fallback.json(),{lightLogo:"/assets/logo_dark.svg",darkLogo:"/assets/logo.svg",watermark:"/assets/footer/Wordmark.svg"});
  const failedReset=await DELETE(new Request(`${url}?theme=light`,{method:"DELETE"})); assert.equal(failedReset.status,500);
});

test("successful upload writes audit event and invalidates branding cache", async()=>{
  setup(); const response=await PUT(uploadRequest()); assert.equal(response.status,200);
  assert.deepEqual(globalThis.__brandingMock.audit[0],{actorId:"actor-1",action:"branding_logo_updated",resourceType:"branding",recordId:"dark"});
  assert.deepEqual(globalThis.__brandingMock.invalidations[0],{tag:"site-branding",profile:"max"});
});

test("branding request body cap rejects oversized declared and actual bodies before form parsing", async()=>{
  setup();
  let read=false;
  const overDeclared={url,method:"PUT",headers:new Headers({"content-length":String(2.5*1024*1024)}),body:{getReader(){read=true;return {read:async()=>({done:true}),cancel:async()=>{}};}}};
  assert.equal((await PUT(overDeclared)).status,413); assert.equal(read,false);

  const large=uploadRequest({bytes:validPng});
  const largeBody=new Uint8Array(2*1024*1024+256*1024+1);
  const missingLength={url,method:"PUT",headers:new Headers({"content-type":"multipart/form-data; boundary=ignored"}),body:new ReadableStream({start(controller){controller.enqueue(largeBody);controller.close();}})};
  assert.equal((await PUT(missingLength)).status,413);
});

test("a valid PNG exactly 2 MB remains accepted", async()=>{
  setup(); const exact=Buffer.alloc(2*1024*1024); validPng.copy(exact);
  const response=await PUT(uploadRequest({bytes:exact}));
  assert.equal(response.status,200);
  assert.equal((await response.json()).url,"https://res.cloudinary.com/test/image/upload/brand.png");
});
