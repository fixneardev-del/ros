import { DashShell } from "@/components/shells/dash-shell";

// The pages both sides open: a job detail page, the account page and the
// notification centre. They follow whichever dashboard the account is
// currently working in, so a provider and a customer never see the same
// navigation on the same page.
export default function SharedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashShell variant="shared">{children}</DashShell>;
}
