import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, connectAuthDB } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import AdminShell from "@/Components/admin/AdminShell";
import { safeLog } from "@/app/lib/safeLog";
import { getBranding } from "@/app/lib/branding";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }) {
  let session = null;
  try {
    await connectAuthDB();
    const requestHeaders = new Headers(await headers());
    session = await auth.api.getSession({ headers: requestHeaders });
  } catch (error) {
    safeLog(console.error, "Admin session lookup failed:", error);
    redirect("/admin/login");
  }

  if (!session?.user || session.user.role !== "admin" || session.user.banned === true) {
    redirect("/admin/login");
  }

  await connectDB();
  const newInquiries = await Inquiry.countDocuments({ status: "new" });
  const logos = await getBranding();

  return (
    <AdminShell user={session.user} newInquiries={newInquiries} logos={logos}>
      {children}
    </AdminShell>
  );
}
