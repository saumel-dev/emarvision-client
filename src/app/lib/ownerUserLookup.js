import { ObjectId } from "mongodb";

export function parseMongoUserId(userId) {
  if (typeof userId !== "string" || !ObjectId.isValid(userId)) return null;
  return new ObjectId(userId);
}

export async function findStoredUser(collection, userId) {
  const objectId = parseMongoUserId(userId);
  if (!objectId) return null;
  return collection.findOne({ _id: objectId }, { projection: { role: 1, isOwner: 1, banned: 1, mustChangePassword: 1 } });
}

export async function findOwnerUser(collection, userId) {
  return findStoredUser(collection, userId);
}
