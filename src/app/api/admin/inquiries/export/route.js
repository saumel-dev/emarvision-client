import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { scheduleAuditLog } from "@/app/lib/auditLog";
import { escapeCsvCell } from "@/app/lib/applicationFilters";

const MAX_EXPORT_ROWS = 5000;

export async function GET() {
  const { error, session } = await requireAdmin();
  if (error) return error;

  let inquiries;
  try {
    await connectDB();
    const total = await Inquiry.countDocuments({});
    if (total > MAX_EXPORT_ROWS) {
      return Response.json({ error: "More than 5,000 inquiries are available. Please narrow the dataset before exporting." }, { status: 413, headers: { "Cache-Control": "no-store, max-age=0" } });
    }
    inquiries = await Inquiry.find({}).sort({ createdAt: -1 }).limit(MAX_EXPORT_ROWS + 1).lean();
    if (inquiries.length > MAX_EXPORT_ROWS) {
      return Response.json({ error: "More than 5,000 inquiries are available. Please narrow the dataset before exporting." }, { status: 413, headers: { "Cache-Control": "no-store, max-age=0" } });
    }
  } catch {
    return Response.json({ error: "Could not export inquiries." }, { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } });
  }

  const cols = ["Name", "Company", "Email", "Phone", "Interest", "Message", "Status", "Date"];
  const escape = escapeCsvCell;

  const rows = inquiries.map((inq) =>
    [
      inq.name, inq.company, inq.email, inq.phone,
      inq.interest, inq.message, inq.status,
      new Date(inq.createdAt).toLocaleDateString("en-US"),
    ].map(escape).join(",")
  );

  const csv = `\uFEFF${[cols.map(escapeCsvCell).join(","), ...rows].join("\r\n")}`;
  const filename = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;

  const response = new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store, max-age=0",
    },
  });
  scheduleAuditLog({ actorId: String(session?.user?.id || ""), action: "inquiries_exported", resourceType: "inquiries_export" });
  return response;
}
