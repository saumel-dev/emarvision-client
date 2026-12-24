export const PUBLIC_CATALOG_CACHE_CONTROL = "public, max-age=0, s-maxage=60, must-revalidate";
export const NO_STORE_CACHE_CONTROL = "no-store";

export function noStoreJson(NextResponse, body, init = {}) {
  const headers = new Headers(init.headers);
  headers.set("Cache-Control", NO_STORE_CACHE_CONTROL);
  return NextResponse.json(body, { ...init, headers });
}
