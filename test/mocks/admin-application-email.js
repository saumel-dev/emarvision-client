export async function sendInquiryAutoReply() {
  const value = globalThis.__adminInquiryMock?.mailResult;
  if (value instanceof Error) throw value;
  return value || { status: "sent", reason: "" };
}
export async function sendApplicationEmails() {
  globalThis.__securityEmailCalls = (globalThis.__securityEmailCalls || 0) + 1;
  const value = globalThis.__adminApplicationMock?.emailResult;
  if (value instanceof Error) throw value;
  return value || { status: "sent", reason: "" };
}
export async function sendStageEmail() {}
