import { requireAdminPage } from "@/app/lib/requireAdminPage";
import AdminAuditLogs from "./AdminAuditLogs";

export default async function AdminAuditLogsPage() {
  await requireAdminPage();
  return <AdminAuditLogs />;
}
