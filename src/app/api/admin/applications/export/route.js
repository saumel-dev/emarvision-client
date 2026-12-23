import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Application from "@/app/lib/models/Application";
import { buildApplicationFilter, escapeCsvCell, formatRiyadhDate } from "@/app/lib/applicationFilters";
import { scheduleAuditLog } from "@/app/lib/auditLog";

const MAX_EXPORT_ROWS = 5000;
const COLUMNS = ["Tracking code", "Date (Asia/Riyadh)", "Service", "Name", "Phone", "Email", "Stage", "Payment status", "Amount", "Currency"];

export async function GET(request) {
  const { error, session } = await requireAdmin();
  if (error) return error;

  const query = buildApplicationFilter(new URL(request.url).searchParams);
  try {
    await connectDB();
    const total = await Application.countDocuments(query);
    if (total > MAX_EXPORT_ROWS) {
      return Response.json({ error: "More than 5,000 applications match these filters. Please narrow your filters and try again." }, { status: 413 });
    }

    const applications = await Application.find(query)
      .select("trackingCode createdAt service.name applicant.name applicant.phone applicant.email stage payment.status payment.amount service.pricing.currency")
      .sort({ createdAt: -1 })
      .limit(MAX_EXPORT_ROWS + 1)
      .lean();
    if (applications.length > MAX_EXPORT_ROWS) {
      return Response.json({ error: "More than 5,000 applications match these filters. Please narrow your filters and try again." }, { status: 413 });
    }

    const rows = applications.map((application) => [
      application.trackingCode, formatRiyadhDate(application.createdAt), application.service?.name,
      application.applicant?.name, application.applicant?.phone, application.applicant?.email,
      application.stage, application.payment?.status, application.payment?.amount, application.service?.pricing?.currency,
    ].map(escapeCsvCell).join(","));

    scheduleAuditLog({ actorId: String(session?.user?.id || ""), action: "applications_exported", resourceType: "applications_export" });
    return new Response(`\uFEFF${[COLUMNS.map(escapeCsvCell).join(","), ...rows].join("\r\n")}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="applications-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch {
    return Response.json({ error: "Could not export applications." }, { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } });
  }
}
