import ServiceDetail from "@/Components/ServiceDetail";

export default async function ServiceDetailPage({ params }) {
  const { productId } = await params;
  return <ServiceDetail productId={productId} />;
}
