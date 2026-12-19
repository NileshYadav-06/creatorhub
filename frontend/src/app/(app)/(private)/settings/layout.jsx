import SettingsNavigation from "@/components/settings/SettingsNavigation";

export default function SettingsLayout({ children }) {
  return (
    <>
      <h1 className="text-[1.75rem] font-bold">Settings</h1>
      <SettingsNavigation />
      {children}
    </>
  );
}
