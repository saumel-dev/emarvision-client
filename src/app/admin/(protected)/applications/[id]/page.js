import ApplicationDetails from "@/Components/admin/ApplicationDetails";

export default async function ApplicationDetailsPage({ params }) {
  const { id } = await params;
  return <ApplicationDetails id={id} />;
}
