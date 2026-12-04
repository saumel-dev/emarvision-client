import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import Sidebar from "@/Components/admin/Sidebar";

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
    <div className="flex h-screen overflow-hidden bg-[#090710]">
      <Sidebar user={session.user} newInquiries={newInquiries} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
