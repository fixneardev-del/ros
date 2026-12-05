import { DashShell } from "@/components/shells/dash-shell";

// The provider dashboard. Every page in this group belongs to the provider
// side, so the navigation is always the provider navigation.
//
// Page guards and the proxy also enforce who may open these pages. Keeping
// the layout free of session reads lets the shell stream inside Suspense.
export default function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashShell variant="provider">{children}</DashShell>;
}
