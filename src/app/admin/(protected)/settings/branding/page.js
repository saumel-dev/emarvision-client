import SettingsTabs from "../SettingsTabs";
import BrandingForm from "./BrandingForm";
import { requireAdminPage } from "@/app/lib/requireAdminPage";

export default async function BrandingSettingsPage() {
  await requireAdminPage();
  return <div className="p-6 lg:p-8">
    <div className="mb-6"><h1 className="font-heading text-2xl font-normal text-white">Settings</h1><p className="mt-1 text-sm text-white/50">Manage brand appearance.</p></div>
    <SettingsTabs active="/admin/settings/branding" />
    <div className="max-w-[900px] rounded-2xl border border-white/10 bg-[#1D1929] p-6"><BrandingForm /></div>
  </div>;
}
