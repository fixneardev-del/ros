"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export type DashNavItem = {
  href: string;
  label: string;
  Icon?: ReactNode;
};

function isActive(pathname: string, href: string) {
  // "/jobs" and "/provide" are section roots, so their tab should not stay
  // selected while the user is on a child page such as /provide/jobs.
  if (href === "/jobs" || href === "/provide") {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The dashboard navigation, in the landing page's style: a row of links with
 * a small icon, and the current page marked with an underline.
 *
 * It renders a plain group of links, not a navigation landmark, because the
 * header and the mobile menu already provide one around it.
 */
export function DashNavLinks({ links }: { links: DashNavItem[] }) {
  const pathname = usePathname();

  return (
    <div className="dash-nav-links">
      {links.map(({ href, label: text, Icon }) => {
        const active = isActive(pathname, href);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={active ? "is-active" : undefined}
          >
            {Icon}
            <span>{text}</span>
          </Link>
        );
      })}
    </div>
  );
}
