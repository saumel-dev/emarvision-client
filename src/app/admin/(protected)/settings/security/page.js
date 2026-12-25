import ChangePasswordForm from "../ChangePasswordForm";
import SettingsTabs from "../SettingsTabs";

export default function SecuritySettingsPage() {
  return <div className="p-6 lg:p-8">
    <div className="mb-6"><h1 className="font-heading text-2xl font-normal text-white">Settings</h1><p className="mt-1 text-sm text-white/50">Manage account security.</p></div>
    <SettingsTabs active="/admin/settings/security" />
    <div className="max-w-[900px] rounded-2xl border border-white/10 bg-[#1D1929] p-6"><h2 className="mb-5 text-sm font-medium uppercase tracking-wider text-white/40">Change Password</h2><ChangePasswordForm /></div>
  </div>;
}
