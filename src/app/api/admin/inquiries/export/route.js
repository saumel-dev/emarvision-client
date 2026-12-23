import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { scheduleAuditLog } from "@/app/lib/auditLog";

export async function GET() {
  const { error, session } = await requireAdmin();
  if (error) return error;

  let inquiries;
  try {
    await connectDB();
    inquiries = await Inquiry.find({}).sort({ createdAt: -1 }).lean();
  } catch {
    return Response.json({ error: "Could not export inquiries." }, { status: 500 });
  }

  const cols = ["Name", "Company", "Email", "Phone", "Interest", "Message", "Status", "Date"];
  const escape = (v) => `"${(v ?? "").toString().replace(/"/g, '""').replace(/\n/g, " ")}"`;

  const rows = inquiries.map((inq) =>
    [
      inq.name, inq.company, inq.email, inq.phone,
      inq.interest, inq.message, inq.status,
      new Date(inq.createdAt).toLocaleDateString("en-US"),
    ].map(escape).join(",")
  );

  const csv = [cols.join(","), ...rows].join("\n");
  const filename = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;

  scheduleAuditLog({ actorId: String(session?.user?.id || ""), action: "inquiries_exported", resourceType: "inquiries_export" });
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
