export const NextResponse = { json: (body, init) => Response.json(body, init), redirect: (url, status) => Response.redirect(url, status) };
export async function after(callback) {
  if (globalThis.__deferAfter) {
    (globalThis.__afterQueue ??= []).push(callback);
    return;
  }
  await callback();
}

export async function flushAfterQueue() {
  const callbacks = globalThis.__afterQueue || [];
  globalThis.__afterQueue = [];
  await Promise.all(callbacks.map((callback) => callback()));
}
