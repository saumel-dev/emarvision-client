import { NextResponse } from "next/server";
import { authDB } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import AuditLog from "@/app/lib/models/AuditLog";

const PAGE_SIZE = 50;

export async function GET(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const requestedPage = Number(new URL(request.url).searchParams.get("page") || 1);
  const validPage = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  try {
    await connectDB();
    const total = await AuditLog.countDocuments({});
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(validPage, pages);
    const logs = await AuditLog.find({})
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean();

    const actorIds = [...new Set(logs.map((log) => log.actorId).filter((id) => typeof id === "string" && id))];
    const users = actorIds.length
      ? await authDB.collection("user").find({ _id: { $in: actorIds } }, { projection: { name: 1, email: 1 } }).toArray()
      : [];
    const userNames = new Map(users.map((user) => [String(user._id), user.name || user.email || String(user._id)]));

    return NextResponse.json({
      entries: logs.map((log) => ({
        time: new Date(log.createdAt).toISOString(),
        admin: userNames.get(log.actorId) || log.actorId,
        action: log.action,
        targetType: log.resourceType,
        targetId: log.recordId || "—",
      })),
      total,
      page,
      pages,
      pageSize: PAGE_SIZE,
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "Could not load audit logs." }, { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } });
  }
}
