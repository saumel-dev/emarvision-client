import { getBranding } from "@/app/lib/branding";
import AdminLoginForm from "./AdminLoginForm";

export default async function AdminLoginPage() {
  const logos = await getBranding();
  return <AdminLoginForm logo={logos.darkLogo} />;
}
