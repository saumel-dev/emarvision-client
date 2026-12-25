export async function connectDB() { const state=globalThis.__brandingMock ??= {}; state.connectCalls=(state.connectCalls||0)+1; if(state.dbError) throw state.dbError; }
