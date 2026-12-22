export const products = [{ id: "test-1", category: "apps", price: 10 }];
export function getItemType() { return "product"; }
const messages = { Products: { items: { "test-1": { title: "Test", description: "Test description" } } } };
export default messages;
