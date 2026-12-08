import PolicyEditor from "./PolicyEditor";

export default function PoliciesPage() {
  return <div className="p-6 lg:p-8"><div className="mb-6"><h1 className="font-heading text-2xl text-white">Legal & client policies</h1><p className="mt-1 text-sm text-white/50">Edit the public policy content and publish updates.</p></div><PolicyEditor /></div>;
}
