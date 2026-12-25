export async function readLimitedFormData(request, maxBytes) {
  const header = request.headers.get("content-length");
  const declared = header && /^\d+$/.test(header) ? Number(header) : null;
  if (declared !== null && declared > maxBytes) return { error: "BODY_TOO_LARGE" };
  if (!request.body) return { error: "INVALID_FORM_DATA" };

  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return { error: "BODY_TOO_LARGE" };
      }
      chunks.push(value);
    }
  } catch {
    return { error: "INVALID_FORM_DATA" };
  }

  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  try {
    const boundedRequest = new Request(request.url, {
      method: request.method,
      headers: request.headers,
      body,
    });
    return { formData: await boundedRequest.formData() };
  } catch {
    return { error: "INVALID_FORM_DATA" };
  }
}
