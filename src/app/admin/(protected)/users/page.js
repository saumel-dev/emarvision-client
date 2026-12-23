import { requireAdminPage } from "@/app/lib/requireAdminPage";
import AdminUsers from "./AdminUsers";

export default async function AdminUsersPage() {
  await requireAdminPage();
  return <AdminUsers />;
}
