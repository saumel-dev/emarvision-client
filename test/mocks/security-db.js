export async function connectDB() {
  globalThis.__securityDbCalls = (globalThis.__securityDbCalls || 0) + 1;
}
