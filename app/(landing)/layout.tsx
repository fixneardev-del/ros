import type { Metadata } from "next";
import { Suspense } from "react";
import { getSessionContext } from "@/lib/permissions";
import { siteFontClasses } from "@/lib/fonts";
import { getSupportEmail } from "@/lib/data/settings";
import { LandingHeader } from "@/components/landing/landing-header";
import { LandingFooter } from "@/components/landing/landing-footer";
import { AnalyticsPageViews } from "@/components/mend/analytics";
import "@/app/design-system.css";
import "@/app/ros-landing.css";

export const metadata: Metadata = {
  title: {
    default: "Repairs and Other Services",
    template: "%s | Repairs and Other Services",
  },
  description:
    "Find local people in Glasgow's West End who repair, alter, refurbish, organise and help. Or offer your own skills.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
};

/**
 * The session read is not cacheable, so it sits behind a Suspense boundary.
 * Without one the landing route cannot be prerendered.
 */
async function Header() {
  const context = await getSessionContext();

  return (
    <LandingHeader
      user={context.user}
      isProvider={Boolean(context.providerProfile)}
    />
  );
}

export default async function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supportEmail = await getSupportEmail();

  return (
    <div className={`landing ${siteFontClasses}`}>
      <Suspense fallback={null}>
        <AnalyticsPageViews />
      </Suspense>

      {/* The skip link lives in the root layout, which wraps this one. */}
      <Suspense fallback={null}>
        <Header />
      </Suspense>

      <main id="main" className="l-main">
        {children}
      </main>

      <LandingFooter supportEmail={supportEmail} />
    </div>
  );
}
