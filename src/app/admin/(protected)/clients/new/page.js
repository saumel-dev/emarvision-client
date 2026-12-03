import ClientForm from "../ClientForm";

export default function NewClientPage() {
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="font-heading text-2xl font-normal text-white">Add client</h1>
        <p className="mt-1 text-sm text-white/50">Create a new client record.</p>
      </div>
      <div className="max-w-2xl">
        <ClientForm />
      </div>
    </div>
  );
}
