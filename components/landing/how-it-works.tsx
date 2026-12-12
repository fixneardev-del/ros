"use client";

import Image from "next/image";
import { useState } from "react";
import { BadgeCheck, Check, Clock3, MapPin, Search, Star, Wrench } from "lucide-react";

type Audience = "customer" | "provider";

type Step = {
  pill: string;
  title: string;
  body: string;
  kind: "post" | "offers" | "done" | "apply" | "jobs" | "reputation";
};

const customerSteps: Step[] = [
  {
    pill: "Step 1",
    title: "Post your job",
    body: "Tell us what you need, your West End postcode, and when it suits you. It takes a couple of minutes.",
    kind: "post",
  },
  {
    pill: "Step 2",
    title: "Get offers from verified providers",
    body: "Approved local providers see jobs that match their services and area. They send clear offers you can compare.",
    kind: "offers",
  },
  {
    pill: "Step 3",
    title: "Choose and get it done",
    body: "Pick the right person, keep details in one place, and leave a review or make a complaint after the job.",
    kind: "done",
  },
];

const providerSteps: Step[] = [
  {
    pill: "Step 1",
    title: "Apply and get verified",
    body: "Create an account and tell us your services, areas, and details. An admin reviews your application before you can send offers.",
    kind: "apply",
  },
  {
    pill: "Step 2",
    title: "Find matching jobs and send offers",
    body: "Browse jobs that match what you do and where you work. Send a clear offer with your price and message.",
    kind: "jobs",
  },
  {
    pill: "Step 3",
    title: "Do the work and build your reputation",
    body: "Complete the job, keep everything in one place, and earn reviews from real local customers.",
    kind: "reputation",
  },
];

const audiences: { id: Audience; label: string; hint: string; Icon: typeof Search }[] = [
  { id: "customer", label: "I need help", hint: "For customers", Icon: Search },
  { id: "provider", label: "I offer services", hint: "For providers", Icon: Wrench },
];

function StepVisual({ kind }: { kind: Step["kind"] }) {
  return (
    <div className="p-4 sm:p-5">
      {kind === "post" && (
        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
          <div>
            <b className="block text-[12px] font-bold">Post a job</b>
            <p className="mt-1 text-[10px] text-[#565b58]">Tell local providers what you need.</p>
            <div className="mt-3 space-y-2">
              <div><span className="mb-1 block text-[8px] font-semibold tracking-wide text-[#565b58] uppercase">Job title</span><div className="rounded-md border border-[#22524c] bg-white px-2 py-1.5 text-[9.5px] shadow-[0_0_0_3px_rgba(141,219,210,0.28)]">Kitchen tap repair</div></div>
              <div><span className="mb-1 block text-[8px] font-semibold tracking-wide text-[#565b58] uppercase">Postcode</span><div className="rounded-md border border-[#e7e0d5] bg-white px-2 py-1.5 text-[9.5px] text-[#1c1e1d]/70">G12</div></div>
              <div className="flex gap-1.5 pt-1"><span className="rounded-full bg-[#22524c] px-2 py-1 text-[8px] font-semibold text-white">Plumbing</span><span className="rounded-full border border-[#e7e0d5] px-2 py-1 text-[8px] font-semibold">This week</span></div>
            </div>
          </div>
          <div className="rounded-xl border border-[#e7e0d5] bg-[#f9f5ef] p-2">
            <div className="relative h-24 overflow-hidden rounded-lg"><Image src="https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=500&q=80" alt="Tap repair" fill className="object-cover" sizes="160px" /></div>
            <p className="mt-2 text-[9px] font-bold">Ready to post</p>
            <p className="text-[8px] text-[#565b58]">Free for customers</p>
          </div>
        </div>
      )}

      {kind === "offers" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between"><b className="text-[12px] font-bold">Offers received</b><span className="rounded-full bg-[#dcf4f1] px-2 py-1 text-[8px] font-bold text-[#22524c]">3 new</span></div>
          {["J. Brown Plumbing", "West End Handyman", "HomeFix Local"].map((name, i) => (
            <div key={name} className="flex items-center justify-between gap-3 rounded-xl border border-[#e7e0d5] bg-white px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#dcf4f1] text-[9px] font-bold text-[#22524c]">{name.split(" ").map(w=>w[0]).slice(0,2).join("")}</span>
                <div><p className="text-[10px] font-bold">{name}</p><p className="text-[8px] text-[#565b58]">Verified · West End postcodes</p></div>
              </div>
              <span className="text-[10px] font-bold text-[#22524c]">{["£45","£50","£48"][i]}</span>
            </div>
          ))}
        </div>
      )}

      {kind === "done" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#dcf4f1] text-[#22524c]"><Check className="h-4 w-4" /></span><b className="text-[12px] font-bold">Job completed</b></div>
          <div className="rounded-xl border border-[#e7e0d5] bg-white p-3">
            <p className="text-[10px] font-bold">Kitchen tap repair</p>
            <p className="mt-1 text-[9px] text-[#565b58]">Completed by a verified local provider.</p>
            <div className="mt-2 flex gap-1">{[1,2,3,4,5].map(i => <Star key={i} className="h-3 w-3 fill-[#22524c] text-[#22524c]" />)}</div>
          </div>
          <div className="flex gap-2"><span className="rounded-lg bg-[#22524c] px-3 py-2 text-[9px] font-semibold text-white">Leave a review</span><span className="rounded-lg border border-[#e7e0d5] px-3 py-2 text-[9px] font-semibold">Make a complaint</span></div>
        </div>
      )}

      {kind === "apply" && (
        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
          <div>
            <b className="block text-[12px] font-bold">Provider application</b>
            <p className="mt-1 text-[10px] text-[#565b58]">Tell us what you do and where you work.</p>
            <div className="mt-3 space-y-2">
              <div><span className="mb-1 block text-[8px] font-semibold tracking-wide text-[#565b58] uppercase">Services</span><div className="rounded-md border border-[#e7e0d5] bg-white px-2 py-1.5 text-[9.5px]">Plumbing, Taps &amp; leaks</div></div>
              <div><span className="mb-1 block text-[8px] font-semibold tracking-wide text-[#565b58] uppercase">Areas covered</span><div className="rounded-md border border-[#e7e0d5] bg-white px-2 py-1.5 text-[9.5px] text-[#1c1e1d]/70">G11, G12, G13</div></div>
              <div className="flex gap-1.5 pt-1"><span className="rounded-full bg-[#22524c] px-2 py-1 text-[8px] font-semibold text-white">Submit application</span></div>
            </div>
          </div>
          <div className="rounded-xl border border-[#e7e0d5] bg-[#f9f5ef] p-3">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#dcf4f1] text-[#22524c]"><BadgeCheck className="h-4 w-4" /></span>
              <p className="text-[9px] font-bold">Admin reviewed</p>
            </div>
            <p className="mt-2 text-[8px] leading-relaxed text-[#565b58]">We check your details before you can send offers to customers.</p>
            <div className="mt-3 space-y-1.5">
              {["Details provided", "Services listed", "Areas confirmed"].map((item) => (
                <div key={item} className="flex items-center gap-1.5 text-[8px] text-[#565b58]">
                  <Check className="h-2.5 w-2.5 text-[#22524c]" />{item}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {kind === "jobs" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between"><b className="text-[12px] font-bold">Jobs matching you</b><span className="rounded-full bg-[#dcf4f1] px-2 py-1 text-[8px] font-bold text-[#22524c]">West End</span></div>
          {[
            { title: "Kitchen tap repair", meta: "Plumbing · G12 · This week" },
            { title: "Radiator not heating", meta: "Plumbing · G11 · Flexible" },
          ].map((job, i) => (
            <div key={job.title} className="rounded-xl border border-[#e7e0d5] bg-white px-3 py-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold">{job.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[8px] text-[#565b58]"><MapPin className="h-2.5 w-2.5" />{job.meta}</p>
                </div>
                <span className={`shrink-0 rounded-md px-2 py-1 text-[8px] font-semibold ${i === 0 ? "bg-[#22524c] text-white" : "border border-[#e7e0d5] text-[#1c1e1d]"}`}>{i === 0 ? "Send offer" : "View"}</span>
              </div>
            </div>
          ))}
          <p className="flex items-center gap-1 pl-1 text-[8px] text-[#565b58]"><Search className="h-2.5 w-2.5" /> Only jobs that match your services and area</p>
        </div>
      )}

      {kind === "reputation" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#dcf4f1] text-[#22524c]"><Check className="h-4 w-4" /></span><b className="text-[12px] font-bold">Job completed</b></div>
          <div className="rounded-xl border border-[#e7e0d5] bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold">Kitchen tap repair</p>
                <p className="mt-1 text-[9px] text-[#565b58]">Customer in G12 marked this job as done.</p>
              </div>
              <span className="rounded-full bg-[#dcf4f1] px-2 py-1 text-[8px] font-bold text-[#22524c]">Paid</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <div className="flex gap-0.5">{[1,2,3,4,5].map(i => <Star key={i} className="h-3 w-3 fill-[#22524c] text-[#22524c]" />)}</div>
              <span className="text-[8px] text-[#565b58]">New review from a real job</span>
            </div>
          </div>
          <div className="rounded-xl border border-[#e7e0d5] bg-[#f9f5ef] px-3 py-2.5">
            <div className="flex items-center gap-2 text-[9px] font-medium text-[#1c1e1d]">
              <Clock3 className="h-3 w-3 text-[#22524c]" />
              <span>Your profile builds trust with every completed job.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function HowItWorks() {
  const [audience, setAudience] = useState<Audience>("customer");
  const steps = audience === "customer" ? customerSteps : providerSteps;

  return (
    <section id="how-it-works" className="relative">
      <div className="border-b border-[#e7e0d5] bg-[#f9f5ef]">
        <div className="wrap">
          <div className="grid gap-5 py-14 md:grid-cols-[46%_54%] md:items-end md:py-20 lg:py-24">
            <div className="md:pr-10">
              <span className="pill">How it works</span>
              <h2 className="mt-4 max-w-[460px] text-[30px] leading-[1.06] sm:text-[38px] lg:text-[44px]">
                {audience === "customer" ? "From job posted to job done" : "From sign-up to your next job"}
              </h2>
              <p className="mt-6 text-[12px] font-semibold tracking-wide text-[#565b58] uppercase">Choose what applies to you</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 sm:max-w-[520px]" role="tablist" aria-label="How it works audience">
                {audiences.map((item) => {
                  const active = audience === item.id;
                  const Icon = item.Icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-controls={`how-it-works-${item.id}`}
                      id={`how-it-works-tab-${item.id}`}
                      onClick={() => setAudience(item.id)}
                      className="flex items-center gap-4 rounded-[18px] px-5 py-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22524c] focus-visible:ring-offset-2"
                      style={{
                        background: active ? "#22524c" : "#fffcf7",
                        color: active ? "#fffcf7" : "#1c1e1d",
                        boxShadow: active ? "0 10px 24px -16px rgba(34,82,76,0.55)" : "inset 0 0 0 1px #d8d1c6",
                        minHeight: 84,
                      }}
                    >
                      <span
                        className="grid h-12 w-12 shrink-0 place-items-center rounded-full"
                        style={{
                          background: active ? "rgba(255,252,247,0.16)" : "#dcf4f1",
                          color: active ? "#fffcf7" : "#22524c",
                        }}
                        aria-hidden="true"
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[15px] font-bold leading-tight sm:text-[16px]">{item.label}</span>
                        <span className="mt-1 block text-[12px] leading-tight" style={{ color: active ? "rgba(255,252,247,0.8)" : "#565b58" }}>
                          {item.hint}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-[12.5px] text-[#565b58]">
                {audience === "customer" ? "Free to post. No obligation to accept an offer." : "Free to apply. You only send offers on jobs that suit you."}
              </p>
            </div>
            <div className="md:border-l md:border-[#e7e0d5] md:bg-[#fffcf7] md:py-2 md:pl-12">
              <div className="mb-5 max-w-[320px]">
                {audience === "customer" ? (
                  <svg viewBox="0 0 320 180" role="img" aria-label="Customer posts a job and receives offers" className="h-auto w-full">
                    <defs>
                      <linearGradient id="hiw-cust-bg" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#dcf4f1" />
                        <stop offset="100%" stopColor="#f4efe6" />
                      </linearGradient>
                    </defs>
                    <rect x="0" y="0" width="320" height="180" rx="24" fill="url(#hiw-cust-bg)" />
                    <circle cx="252" cy="44" r="34" fill="#8ddbd2" fillOpacity="0.35" />
                    <circle cx="56" cy="142" r="28" fill="#22524c" fillOpacity="0.06" />
                    <rect x="34" y="34" width="150" height="112" rx="16" fill="#fffcf7" stroke="#e7e0d5" />
                    <rect x="50" y="52" width="62" height="7" rx="3.5" fill="#22524c" fillOpacity="0.18" />
                    <rect x="50" y="67" width="118" height="10" rx="5" fill="#1c1e1d" fillOpacity="0.08" />
                    <rect x="50" y="83" width="94" height="10" rx="5" fill="#1c1e1d" fillOpacity="0.08" />
                    <rect x="50" y="103" width="44" height="20" rx="10" fill="#22524c" />
                    <text x="62" y="116" fontSize="8" fontFamily="Arial, sans-serif" fontWeight="700" fill="#fffcf7">Post job</text>
                    <rect x="100" y="103" width="40" height="20" rx="10" fill="#dcf4f1" />
                    <text x="109" y="116" fontSize="8" fontFamily="Arial, sans-serif" fontWeight="700" fill="#22524c">Free</text>
                    <g transform="translate(196 62)">
                      <rect x="0" y="0" width="96" height="42" rx="12" fill="#fffcf7" stroke="#e7e0d5" />
                      <circle cx="20" cy="21" r="11" fill="#dcf4f1" />
                      <path d="M16 21l3 3 6-7" fill="none" stroke="#22524c" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      <text x="36" y="18" fontSize="8" fontFamily="Arial, sans-serif" fontWeight="700" fill="#1c1e1d">Offer received</text>
                      <text x="36" y="30" fontSize="7" fontFamily="Arial, sans-serif" fill="#565b58">£45 · Local pro</text>
                    </g>
                    <g transform="translate(204 112)">
                      <rect x="0" y="0" width="84" height="34" rx="10" fill="#fffcf7" stroke="#e7e0d5" />
                      <text x="12" y="15" fontSize="7" fontFamily="Arial, sans-serif" fontWeight="700" fill="#1c1e1d">Job done</text>
                      <path d="M12 24l2.2 2.2 4.8-5" fill="none" stroke="#22524c" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      <text x="24" y="26" fontSize="6.5" fontFamily="Arial, sans-serif" fill="#565b58">Review left</text>
                    </g>
                    <path d="M184 90 C194 90, 194 83, 196 83" fill="none" stroke="#22524c" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 3" />
                    <path d="M246 104 C246 110, 246 110, 246 112" fill="none" stroke="#22524c" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 3" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 320 180" role="img" aria-label="Provider gets approved and sends offers" className="h-auto w-full">
                    <defs>
                      <linearGradient id="hiw-prov-bg" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#f4efe6" />
                        <stop offset="100%" stopColor="#dcf4f1" />
                      </linearGradient>
                    </defs>
                    <rect x="0" y="0" width="320" height="180" rx="24" fill="url(#hiw-prov-bg)" />
                    <circle cx="70" cy="42" r="34" fill="#8ddbd2" fillOpacity="0.28" />
                    <circle cx="270" cy="140" r="30" fill="#22524c" fillOpacity="0.06" />
                    <rect x="34" y="38" width="118" height="104" rx="16" fill="#fffcf7" stroke="#e7e0d5" />
                    <circle cx="93" cy="66" r="18" fill="#dcf4f1" stroke="#cfe7e3" />
                    <path d="M93 60a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm-10 24c0-5 4-9 10-9s10 4 10 9" fill="none" stroke="#22524c" strokeWidth="1.8" strokeLinecap="round" />
                    <text x="62" y="102" fontSize="8" fontFamily="Arial, sans-serif" fontWeight="700" fill="#1c1e1d">Provider profile</text>
                    <rect x="54" y="110" width="78" height="18" rx="9" fill="#22524c" />
                    <text x="67" y="122" fontSize="7.5" fontFamily="Arial, sans-serif" fontWeight="700" fill="#fffcf7">Approved</text>
                    <g transform="translate(170 44)">
                      <rect x="0" y="0" width="118" height="44" rx="12" fill="#fffcf7" stroke="#e7e0d5" />
                      <rect x="12" y="11" width="22" height="22" rx="7" fill="#f4efe6" />
                      <path d="M19 22h8M23 18v8" stroke="#22524c" strokeWidth="1.6" strokeLinecap="round" />
                      <text x="42" y="19" fontSize="8" fontFamily="Arial, sans-serif" fontWeight="700" fill="#1c1e1d">Matching job</text>
                      <text x="42" y="32" fontSize="7" fontFamily="Arial, sans-serif" fill="#565b58">G12 · Plumbing</text>
                    </g>
                    <g transform="translate(182 100)">
                      <rect x="0" y="0" width="106" height="44" rx="12" fill="#fffcf7" stroke="#e7e0d5" />
                      <circle cx="20" cy="22" r="11" fill="#dcf4f1" />
                      <path d="M16 22l3 3 6-7" fill="none" stroke="#22524c" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      <text x="36" y="19" fontSize="8" fontFamily="Arial, sans-serif" fontWeight="700" fill="#1c1e1d">Offer sent</text>
                      <text x="36" y="32" fontSize="7" fontFamily="Arial, sans-serif" fill="#565b58">Build reputation</text>
                    </g>
                    <path d="M152 84 C162 84, 164 70, 170 66" fill="none" stroke="#22524c" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 3" />
                    <path d="M228 88 C228 94, 232 96, 234 100" fill="none" stroke="#22524c" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 3" />
                  </svg>
                )}
              </div>
              <p className="max-w-[540px] text-[15.5px] leading-relaxed text-[#565b58] md:text-[16.5px]">
                {audience === "customer"
                  ? "Simple for customers, clear for providers. No complicated process — just the details people need to get work done."
                  : "A clear way to find local work. Get approved, see jobs that match you, and build trust with every review."}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div id={`how-it-works-${audience}`} role="tabpanel" aria-labelledby={`how-it-works-tab-${audience}`}>
        {steps.map((step, index) => (
          <article key={`${audience}-${step.pill}`} className="border-t border-[#e7e0d5] bg-[#f9f5ef]">
            <div className="wrap">
              <div className="grid md:grid-cols-[46%_54%]">
                <div className="flex items-center py-9 md:min-h-[380px] md:py-12 md:pr-12">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="pill">{step.pill}</span>
                      <span className="text-[11px] font-semibold tracking-wide text-[#565b58]">0{index + 1} / 0{steps.length}</span>
                    </div>
                    <h3 className="mt-4 text-[25px] leading-[1.1] sm:text-[30px]">{step.title}</h3>
                    <p className="mt-2.5 max-w-[420px] text-[15px] leading-relaxed text-[#565b58]">{step.body}</p>
                  </div>
                </div>
                <div className="relative min-h-[300px] md:min-h-[380px] md:border-l md:border-[#e7e0d5] md:bg-[#fffcf7]">
                  <div className="absolute inset-x-0 top-8 bottom-0 overflow-hidden rounded-t-[22px] border border-b-0 border-[#e7e0d5] bg-[#f9f5ef] md:left-10">
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(141,219,210,0.2),transparent_65%)]" />
                    <div className="absolute inset-x-4 top-6 bottom-0 overflow-hidden rounded-t-[14px] border border-[#e7e0d5] bg-[#fffcf7] shadow-[0_18px_40px_-26px_rgba(28,30,29,0.5)] sm:inset-x-8">
                      <div className="flex items-center gap-2 border-b border-[#e7e0d5] bg-[#f4efe6]/70 px-3 py-2">
                        <span className="flex gap-1"><i className="h-1.5 w-1.5 rounded-full bg-[#1c1e1d]/20" /><i className="h-1.5 w-1.5 rounded-full bg-[#1c1e1d]/20" /><i className="h-1.5 w-1.5 rounded-full bg-[#1c1e1d]/20" /></span>
                        <span className="mx-auto rounded-full bg-white px-3 py-1 text-[9px] text-[#565b58] ring-1 ring-[#e7e0d5]">hireros.com</span>
                        <span className="w-4" />
                      </div>
                      <StepVisual kind={step.kind} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
