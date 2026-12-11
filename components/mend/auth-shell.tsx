import type { ReactNode } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { RosLogo } from "@/components/landing/ros-logo";

const points = [
  "Post jobs and compare local offers",
  "Contact details stay private until you accept an offer",
  "No commission — agree work and payment directly",
];

/**
 * The sign-in and sign-up pages.
 *
 * They use the landing page design: the same cream page, the same forest
 * green actions, the same warm borders and the same tight headings, so a
 * visitor who lands on ROS and signs up is never moved into a different
 * looking product.
 */
export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="wrap" style={{ paddingBlock: "48px 64px" }}>
      <div
        className="l-auth"
        style={{
          display: "grid",
          gap: 32,
          alignItems: "start",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
        }}
      >
        <div className="l-auth-aside">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 22,
            }}
          >
            <RosLogo />
            <span
              style={{ fontWeight: 800, letterSpacing: "-0.028em", fontSize: 18 }}
            >
              Repairs &amp; Other Services
            </span>
          </div>

          {eyebrow ? (
            <span className="pill" style={{ display: "inline-flex" }}>
              {eyebrow}
            </span>
          ) : null}

          <h1
            style={{
              marginTop: 14,
              maxWidth: 560,
              fontSize: "clamp(30px, 4vw, 44px)",
              fontWeight: 800,
              letterSpacing: "-0.028em",
              lineHeight: 1.08,
            }}
          >
            {title}
          </h1>

          {description ? (
            <p
              style={{
                marginTop: 14,
                maxWidth: 560,
                fontSize: 16,
                lineHeight: 1.6,
                color: "var(--color-muted)",
              }}
            >
              {description}
            </p>
          ) : null}

          <ul
            style={{
              marginTop: 26,
              display: "grid",
              gap: 12,
              padding: 0,
              listStyle: "none",
              maxWidth: 520,
            }}
          >
            {points.map((point) => (
              <li
                key={point}
                style={{ display: "flex", gap: 10, alignItems: "flex-start" }}
              >
                <span
                  aria-hidden
                  style={{
                    marginTop: 2,
                    display: "inline-flex",
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    alignItems: "center",
                    justifyContent: "center",
                    background: "var(--color-mint-soft)",
                    color: "var(--color-forest)",
                    flex: "none",
                  }}
                >
                  <Check size={14} />
                </span>
                <span style={{ color: "var(--color-muted)", lineHeight: 1.55 }}>
                  {point}
                </span>
              </li>
            ))}
          </ul>

          <div
            style={{
              marginTop: 28,
              padding: 18,
              borderRadius: 16,
              border: "1px solid var(--color-line)",
              background: "var(--color-surface)",
              maxWidth: 520,
            }}
          >
            <p
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontWeight: 700,
                margin: 0,
              }}
            >
              <ShieldCheck size={18} aria-hidden />
              Safe, local, and clear
            </p>
            <p
              style={{
                marginTop: 8,
                marginBottom: 0,
                color: "var(--color-muted)",
                lineHeight: 1.55,
                fontSize: 14,
              }}
            >
              Providers are reviewed before going live. You choose who to
              contact, and you only share contact details when you accept an
              offer.
            </p>
          </div>
        </div>

        <div>
          <div
            className="l-auth-card"
            style={{
              border: "1px solid var(--color-line)",
              background: "var(--color-surface)",
              borderRadius: 20,
              padding: 28,
              boxShadow: "0 20px 44px -34px rgba(28,30,29,.35)",
            }}
          >
            {children}
          </div>
          {footer ? (
            <p
              className="l-auth-footer"
              style={{ marginTop: 16, fontSize: 14, color: "var(--color-muted)" }}
            >
              {footer}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
