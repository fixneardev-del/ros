import { DashShell } from "@/components/shells/dash-shell";

// The customer dashboard. Every page in this group belongs to the customer
// side, so the navigation is always the customer navigation.
export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashShell variant="customer">{children}</DashShell>;
}
