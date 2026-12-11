import type { ReactNode } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { RosLogo } from "@/components/landing/ros-logo";

const points = [
  "Post jobs and compare local offers",
  "Contact details stay private until you accept an offer",
  "No commission — agree work and payment directly",
];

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
    <div className="l-container">
      <div
        className="l-auth"
        style={{
          display: "grid",
          gap: 24,
          alignItems: "start",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
          paddingTop: 24,
          paddingBottom: 24,
        }}
      >
        <div className="l-auth-aside" style={{ padding: "8px 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
            <RosLogo />
            <span style={{ fontWeight: 800, letterSpacing: "-0.02em" }}>Repairs &amp; Other Services</span>
          </div>
          {eyebrow ? <p className="l-kicker">{eyebrow}</p> : null}
          <h1 className="l-auth-title" style={{ marginTop: 10, maxWidth: 560 }}>
            {title}
          </h1>
          {description ? (
            <p className="l-auth-description" style={{ marginTop: 14, maxWidth: 560 }}>
              {description}
            </p>
          ) : null}

          <ul style={{ marginTop: 24, display: "grid", gap: 12, padding: 0, listStyle: "none", maxWidth: 520 }}>
            {points.map((point) => (
              <li key={point} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <span
                  aria-hidden
                  style={{
                    marginTop: 2,
                    display: "inline-flex",
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    alignItems: "center",
                    justifyContent: "center",
                    background: "var(--l-ros-green, #22524c)",
                    color: "white",
                    flex: "none",
                  }}
                >
                  <Check size={13} />
                </span>
                <span style={{ color: "var(--l-muted, #565b58)", lineHeight: 1.55 }}>{point}</span>
              </li>
            ))}
          </ul>

          <div
            className="panel"
            style={{
              marginTop: 28,
              padding: 18,
              borderRadius: 16,
              border: "1px solid var(--l-line, #e7e0d5)",
              background: "var(--l-surface, #fffcf7)",
              maxWidth: 520,
            }}
          >
            <p style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, margin: 0 }}>
              <ShieldCheck size={18} aria-hidden />
              Safe, local, and clear
            </p>
            <p style={{ marginTop: 8, marginBottom: 0, color: "var(--l-muted, #565b58)", lineHeight: 1.55, fontSize: 14 }}>
              Providers are reviewed before going live. You choose who to contact, and you only share contact details when you accept an offer.
            </p>
          </div>
        </div>

        <div>
          <div
            className="l-auth-card"
            style={{
              border: "1px solid var(--l-line, #e7e0d5)",
              background: "var(--l-surface, #fffcf7)",
              borderRadius: 20,
              padding: 24,
              boxShadow: "0 20px 44px -34px rgba(28,30,29,.35)",
            }}
          >
            {children}
          </div>
          {footer ? <p className="l-auth-footer" style={{ marginTop: 14, fontSize: 14 }}>{footer}</p> : null}
        </div>
      </div>
    </div>
  );
}
