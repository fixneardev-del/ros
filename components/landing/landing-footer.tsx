import Link from "next/link";
import { RosLogo } from "@/components/landing/ros-logo";

/**
 * The site footer.
 *
 * The same footer serves the landing page, the public pages and the
 * dashboards, because it is part of the one design. The dashboards pass the
 * account's role, so the links never point at a page the account cannot
 * open: an admin cannot post a job or offer services, and a customer who is
 * not an approved provider has no matching jobs to look at.
 */
export function LandingFooter({
  supportEmail,
  variant = "public",
}: {
  supportEmail: string;
  variant?: "public" | "customer" | "provider" | "admin";
}) {
  const workLinks = {
    public: [
      { href: "/search", label: "Find local help" },
      { href: "/post-job", label: "Post a job" },
      { href: "/provide/apply", label: "Offer your services" },
      { href: "/provide/jobs", label: "Matching jobs" },
      { href: "/community", label: "Community" },
    ],
    customer: [
      { href: "/search", label: "Find local help" },
      { href: "/post-job", label: "Post a job" },
      { href: "/provide/apply", label: "Offer your services" },
      { href: "/community", label: "Community" },
    ],
    provider: [
      { href: "/search", label: "Find local help" },
      { href: "/post-job", label: "Post a job" },
      { href: "/provide/jobs", label: "Matching jobs" },
      { href: "/community", label: "Community" },
    ],
    admin: [
      { href: "/search", label: "Find local help" },
      { href: "/community", label: "Community" },
    ],
  }[variant];

  return (
    <footer className="l-footer">
      <div className="l-container">
        <div className="l-footer-grid">
          <div>
            <Link href="/" className="l-brand">
              <RosLogo />
              Repairs &amp; Other Services
            </Link>
            <p className="l-footer-copy">
              A local marketplace for Glasgow&apos;s West End. Providers are
              independent. We do not guarantee qualifications, insurance or
              checks unless a profile says so.
            </p>
          </div>

          <div>
            <h2>Find work</h2>
            <ul>
              {workLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2>Legal</h2>
            <ul>
              <li>
                <Link href="/privacy">Privacy notice</Link>
              </li>
              <li>
                <Link href="/terms">Terms of use</Link>
              </li>
              <li>
                <Link href="/cookies">Cookie notice</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2>Contact</h2>
            <ul>
              <li>
                <Link href="/contact">Contact us</Link>
              </li>
              {supportEmail ? (
                <li>
                  <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
