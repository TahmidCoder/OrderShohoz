import AuthProvider from "@/components/AuthProvider";

export const metadata = {
  title: "Settings",
  description:
    "Manage your OrderShohoz account, profile, branding, and security settings.",
};

export default function SettingsLayout({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
