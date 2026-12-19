import type { Metadata } from "next";
import { RosFaq } from "@/components/landing/ros-faq";
import { faqs } from "@/lib/faq";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description:
    "How posting a job, choosing a provider, reviews and complaints work on Repairs and Other Services.",
};

/**
 * The FAQ has a page of its own.
 *
 * It used to exist only as a section on the home page, with nothing on the
 * site linking to it, so the only way to reach those questions was to know
 * they were there. This page is that same list, on a page of its own, in
 * the footer for anyone who wants it.
 */
export default function FaqPage() {
  return (
    <div className="l-container s-page">
      <p className="l-kicker">Help</p>
      <h1 className="mt-3">Frequently asked questions</h1>
      <p className="mt-3 max-w-[70ch] text-muted">
        The questions people ask before they post a job or hire a provider.
        If yours is not here, use the contact form and we will answer it.
      </p>

      <div className="mt-8">
        <RosFaq faqs={faqs} />
      </div>

      <div className="mt-10 rounded-control border border-line bg-surface p-5">
        <p className="font-bold">Still not answered?</p>
        <p className="mt-1 text-sm text-muted">
          Ask us directly. We read every message.
        </p>
        <a
          href="/contact"
          className="mt-3 inline-flex min-h-10 items-center rounded-control border border-primary px-4 text-sm font-bold text-primary hover:bg-info-bg"
        >
          Contact us
        </a>
      </div>
    </div>
  );
}
