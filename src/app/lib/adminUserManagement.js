import { randomUUID } from "node:crypto";
import { parseMongoUserId } from "@/app/lib/ownerUserLookup";

const LOCK_ID = "active-admin-users";
const LOCK_LEASE_MS = 60 * 1000;
const LOCK_RETRY_MS = 25;
const LOCK_WAIT_MS = 10 * 1000;

export function isUserDisabled(user, now = new Date()) {
  return user.banned === true && (!user.banExpires || new Date(user.banExpires) > now);
}

export function createAdminUserManagement({ collection, lockCollection, sessionCollection, accountCollection, banUser, unbanUser, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), now = () => new Date() }) {
  async function withLock(callback) {
    const owner = randomUUID();
    const deadline = Date.now() + LOCK_WAIT_MS;
    while (true) {
      const timestamp = now();
      try {
        const lock = await lockCollection.findOneAndUpdate(
          { _id: LOCK_ID, $or: [{ expiresAt: { $lte: timestamp } }, { expiresAt: { $exists: false } }] },
          { $set: { owner, expiresAt: new Date(timestamp.getTime() + LOCK_LEASE_MS) } },
          { upsert: true, returnDocument: "after" },
        );
        if (lock?.owner === owner) {
          try { return await callback(); }
          finally { await lockCollection.deleteOne({ _id: LOCK_ID, owner }); }
        }
      } catch (error) {
        if (error?.code !== 11000) throw error;
      }
      if (Date.now() >= deadline) throw new Error("ADMIN_LOCK_TIMEOUT");
      await wait(LOCK_RETRY_MS);
    }
  }

  async function list() {
    const users = await collection.find({ role: "admin" }, { projection: { name: 1, email: 1, role: 1, isOwner: 1, banned: 1, banExpires: 1 } }).toArray();
    return users.map((user) => ({
      id: String(user._id),
      name: user.name ?? "",
      email: user.email ?? "",
      isOwner: user.isOwner === true,
      disabled: isUserDisabled(user, now()),
    })).sort((a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email));
  }

  async function deactivate({ userId, actorId, headers }) {
    const objectId = parseMongoUserId(userId);
    if (!objectId) throw new Error("ADMIN_NOT_FOUND");
    if (String(userId) === String(actorId)) throw new Error("CANNOT_DISABLE_SELF");
    return withLock(async () => {
      const target = await collection.findOne({ _id: objectId, role: "admin" });
      if (!target) throw new Error("ADMIN_NOT_FOUND");
      if (target.isOwner === true) throw new Error("CANNOT_DISABLE_OWNER");
      if (!isUserDisabled(target, now())) {
        const admins = await collection.find({ role: "admin" }, { projection: { banned: 1, banExpires: 1 } }).toArray();
        const activeCount = admins.filter((user) => !isUserDisabled(user, now())).length;
        if (activeCount <= 1) throw new Error("LAST_ACTIVE_ADMIN");
      }
      return banUser({ body: { userId: String(userId), banReason: "Admin account disabled" }, headers });
    });
  }

  async function activate({ userId, headers }) {
    const objectId = parseMongoUserId(userId);
    if (!objectId) throw new Error("ADMIN_NOT_FOUND");
    const target = await collection.findOne({ _id: objectId, role: "admin" });
    if (!target) throw new Error("ADMIN_NOT_FOUND");
    return unbanUser({ body: { userId: String(userId) }, headers });
  }

  async function remove({ userId, actorId, headers }) {
    const objectId = parseMongoUserId(userId);
    if (!objectId) throw new Error("ADMIN_NOT_FOUND");
    if (String(userId) === String(actorId)) throw new Error("CANNOT_REMOVE_SELF");
    return withLock(async () => {
      const target = await collection.findOne({ _id: objectId, role: "admin" });
      if (!target) throw new Error("ADMIN_NOT_FOUND");
      if (target.isOwner === true) throw new Error("CANNOT_REMOVE_OWNER");
      const activeAdmins = await collection.find({ role: "admin" }, { projection: { banned: 1, banExpires: 1 } }).toArray();
      if (!isUserDisabled(target, now()) && activeAdmins.filter((user) => !isUserDisabled(user, now())).length <= 1) throw new Error("LAST_ACTIVE_ADMIN");
      // Revoke access before deleting dependent records. If any later delete fails,
      // the retained user record remains banned and a retry can finish cleanup.
      if (!isUserDisabled(target, now())) await banUser({ body: { userId: String(userId), banReason: "Admin account removed" }, headers });
      await sessionCollection.deleteMany({ userId: objectId });
      await accountCollection.deleteMany({ userId: objectId });
      const deleted = await collection.deleteOne({ _id: objectId, role: "admin", isOwner: { $ne: true } });
      if (!deleted.deletedCount) throw new Error("ADMIN_NOT_FOUND");
    });
  }

  return { list, deactivate, activate, remove };
}
