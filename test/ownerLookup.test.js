import assert from "node:assert/strict";
import test from "node:test";
import { ObjectId } from "mongodb";
import { findOwnerUser } from "../src/app/lib/ownerUserLookup.js";

test("owner lookup matches Better Auth Mongo ObjectId using the session string id", async () => {
  const id = new ObjectId();
  let filter;
  const owner = await findOwnerUser({ findOne: async (query) => { filter = query; return query._id.equals(id) ? { isOwner: true } : null; } }, id.toHexString());
  assert.equal(filter._id instanceof ObjectId, true);
  assert.equal(owner.isOwner, true);
});

test("invalid owner id is denied without querying the user collection", async () => {
  let queries = 0;
  const user = await findOwnerUser({ findOne: async () => { queries += 1; return null; } }, "not-an-object-id");
  assert.equal(user, null);
  assert.equal(queries, 0);
});
