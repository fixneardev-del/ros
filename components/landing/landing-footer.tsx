import Link from "next/link";
import { RosLogo } from "@/components/landing/ros-logo";

/**
 * The site footer.
 *
 * It belongs to the public site: the landing page and the public pages. The
 * dashboards have no footer, because a signed-in page is a working page.
 */
export function LandingFooter({ supportEmail }: { supportEmail: string }) {
  const workLinks = [
    { href: "/search", label: "Find local help" },
    { href: "/post-job", label: "Post a job" },
    { href: "/provide/apply", label: "Offer your services" },
    { href: "/provide/jobs", label: "Matching jobs" },
    { href: "/community", label: "Community" },
  ];

  return (
    <footer className="l-footer">
      <div className="l-container">
        <div className="l-footer-grid">
          <div>
            <Link href="/" className="l-brand" aria-label="ROS home">
              <RosLogo />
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
              <li>
                <Link href="/faq">Frequently asked questions</Link>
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
