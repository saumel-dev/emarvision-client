import { redirect } from "next/navigation";
import { requireAdmin } from "@/app/lib/requireAdmin";

export async function requireAdminPage() {
  let result;
  try {
    result = await requireAdmin();
  } catch {
    result = null;
  }

  if (result?.passwordChangeRequired) {
    redirect("/admin/settings/security");
  }
  if (!result?.session?.user || result.session.user.role !== "admin") {
    redirect("/admin/login");
  }

  return result.session;
}
