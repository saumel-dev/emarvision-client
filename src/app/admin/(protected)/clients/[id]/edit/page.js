import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import Client from "@/app/lib/models/Client";
import { notFound } from "next/navigation";
import ClientForm from "../../ClientForm";

export default async function EditClientPage({ params }) {
  await requireAdminPage();
  const { id } = await params;
  await connectDB();
  const client = await Client.findById(id).lean();
  if (!client) notFound();

  const data = {
    _id: String(client._id),
    name: client.name,
    company: client.company,
    email: client.email,
    phone: client.phone,
    region: client.region,
    status: client.status,
    notes: client.notes,
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="font-heading text-2xl font-normal text-white">Edit client</h1>
        <p className="mt-1 text-sm text-white/50">{client.name}</p>
      </div>
      <div className="max-w-2xl">
        <ClientForm initial={data} />
      </div>
    </div>
  );
}
