import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import AdminShell from "@/Components/admin/AdminShell";

export default async function ProtectedAdminLayout({ children }) {
  let session = null;
  try {
    session = await auth.api.getSession({ headers: await headers() });
  } catch {
    redirect("/admin/login");
  }

  if (!session?.user) {
    redirect("/admin/login");
  }

  await connectDB();
  const newInquiries = await Inquiry.countDocuments({ status: "new" });

  return (
    <AdminShell user={session.user} newInquiries={newInquiries}>
      {children}
    </AdminShell>
  );
}
