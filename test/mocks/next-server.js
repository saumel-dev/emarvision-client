export const NextResponse = { json: (body, init) => Response.json(body, init) };
export async function after(callback) { await callback(); }
