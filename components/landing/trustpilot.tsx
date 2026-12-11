"use client";

import { useEffect } from "react";
import { Star } from "lucide-react";

/**
 * The Trustpilot widget.
 *
 * Trustpilot renders the live score from the business unit id. When that id
 * is not configured the component falls back to a plain link so the page
 * never shows an empty box or a made up number.
 */
export function TrustpilotWidget({
  businessUnitId,
  templateId,
  profileUrl,
}: {
  businessUnitId: string;
  templateId?: string;
  profileUrl: string;
}) {
  useEffect(() => {
    if (!templateId) return;

    const id = "trustpilot-widget-script";
    if (document.getElementById(id)) return;

    const script = document.createElement("script");
    script.id = id;
    script.src = "https://widget.trustpilot.com/bootstrap/v5/tp.widget.js";
    script.async = true;
    document.body.appendChild(script);
  }, [templateId]);

  if (!templateId) {
    return (
      <a
        href={profileUrl}
        target="_blank"
        rel="noreferrer noopener"
        className="inline-flex items-center gap-2 rounded-control border border-line-strong bg-surface px-4 py-2 text-sm font-bold text-foreground hover:bg-info-bg"
      >
        <Star className="size-4 fill-primary text-primary" aria-hidden />
        Read our reviews on Trustpilot
      </a>
    );
  }

  return (
    <div
      className="trustpilot-widget"
      data-locale="en-GB"
      data-template-id={templateId}
      data-businessunit-id={businessUnitId}
    >
      <a href={profileUrl} target="_blank" rel="noreferrer noopener">
        Read our reviews on Trustpilot
      </a>
    </div>
  );
}

/**
 * The trust block shown on the landing page. It always offers a way to read
 * or leave a Trustpilot review, and only shows a score when one is real.
 */
export function TrustpilotCard({
  businessUnitId,
  templateId,
  profileUrl,
  score,
}: {
  businessUnitId: string | null;
  templateId: string | null;
  profileUrl: string;
  score: string | null;
}) {
  const hasWidget = Boolean(businessUnitId && templateId);

  return (
    <div className="rounded-[18px] border border-[#e7e0d5] bg-[#f9f5ef] p-6 md:p-8">
      <span className="pill">Trustpilot</span>
      <h3 className="mt-4 text-[22px] leading-snug font-bold tracking-[-0.02em] md:text-[26px]">
        Real reviews from real customers
      </h3>

      {score ? (
        <p className="mt-3 flex items-center gap-2 text-[15px] font-semibold text-[#1c1e1d]">
          <Star className="size-4 fill-[#22524c] text-[#22524c]" aria-hidden />
          Rated <b>{score}</b> on Trustpilot
        </p>
      ) : (
        <p className="mt-3 text-[15px] leading-relaxed text-[#565b58]">
          Every job on ROS can be reviewed. Our Trustpilot score grows as more
          people share how their repairs went.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {hasWidget ? (
          <TrustpilotWidget
            businessUnitId={businessUnitId as string}
            templateId={templateId as string}
            profileUrl={profileUrl}
          />
        ) : (
          <a
            href={profileUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 rounded-control border border-line-strong bg-surface px-4 py-2 text-sm font-bold text-foreground hover:bg-info-bg"
          >
            <Star className="size-4 fill-primary text-primary" aria-hidden />
            {score ? "See our Trustpilot reviews" : "Read our Trustpilot reviews"}
          </a>
        )}
        <a
          href={`${profileUrl}?review=new`}
          target="_blank"
          rel="noreferrer noopener"
          className="text-sm font-bold text-[#22524c] underline underline-offset-4"
        >
          Leave us a review
        </a>
      </div>
    </div>
  );
}
