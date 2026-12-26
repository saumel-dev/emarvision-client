import ApplicationDetails from "@/Components/admin/ApplicationDetails";
import { requireAdminPage } from "@/app/lib/requireAdminPage";

export default async function ApplicationDetailsPage({ params }) {
  await requireAdminPage();
  const { id } = await params;
  return <ApplicationDetails id={id} />;
}
