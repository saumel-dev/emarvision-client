export async function sendInquiryAutoReply() {
  const value = globalThis.__adminInquiryMock.mailResult;
  if (value instanceof Error) throw value;
  return value || { status: "sent", reason: "" };
}
