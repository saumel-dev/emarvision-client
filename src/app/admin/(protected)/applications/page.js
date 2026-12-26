import ApplicationsList from "@/Components/admin/ApplicationsList";
import { requireAdminPage } from "@/app/lib/requireAdminPage";

export default async function ApplicationsPage() {
  await requireAdminPage();
  return <ApplicationsList />;
}
