import ApplicationWizard from "@/Components/ApplicationWizard";

export default async function ApplyServicePage({ params }) {
  const { productId } = await params;
  return <ApplicationWizard productId={productId} />;
}
