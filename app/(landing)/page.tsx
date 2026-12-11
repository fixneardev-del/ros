import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Clock3,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  Star,
  Wrench,
} from "lucide-react";
import { RosFaq } from "@/components/landing/ros-faq";

const trustpilotUrl = process.env.NEXT_PUBLIC_TRUSTPILOT_URL ?? "https://uk.trustpilot.com/";
const trustpilotScore = process.env.NEXT_PUBLIC_TRUSTPILOT_SCORE;

const checks = [
  "Verified local providers in Great Barr",
  "Clear offers, no hidden fees",
  "Free for customers to post jobs",
];

const problems = [
  {
    title: "Hard to know who to trust",
    body: "You ask around, scroll through random listings, and still don’t know if the person will turn up or do the job properly.",
    icon: Search,
  },
  {
    title: "Chasing quotes is tiring",
    body: "Messages, missed calls, vague prices. Getting a simple job sorted can take longer than the job itself.",
    icon: MessageSquare,
  },
  {
    title: "No clear record when things go wrong",
    body: "When there’s no proper trail, it’s harder to compare offers, follow up, or get help if something isn’t right.",
    icon: Clock3,
  },
];

const steps = [
  {
    pill: "Step 1",
    title: "Post your job",
    body: "Tell us what you need, where you are in Great Barr (B42–B44), and when it suits you. It takes a couple of minutes.",
  },
  {
    pill: "Step 2",
    title: "Get offers from verified providers",
    body: "Approved local providers see jobs that match their services and area. They send offers with a clear message and price.",
  },
  {
    pill: "Step 3",
    title: "Choose and get it done",
    body: "Compare offers, pick the right person, and keep the details in one place. After the job, you can leave feedback or make a complaint if needed.",
  },
];

const features = [
  {
    icon: ShieldCheck,
    title: "Providers are checked before approval",
    body: "Providers apply and are reviewed before they can send offers. That gives customers a safer starting point.",
  },
  {
    icon: MapPin,
    title: "Built for Great Barr first",
    body: "ROS is local-first, covering B42–B44. That means nearby providers who actually work in your area.",
  },
  {
    icon: MessageSquare,
    title: "Clear offers in one place",
    body: "Post once and receive offers in your dashboard. No messy group chats or lost messages.",
  },
  {
    icon: Star,
    title: "Reviews and accountability",
    body: "After a completed job, customers and providers can leave feedback. If something goes wrong, there’s a clear way to raise a complaint.",
  },
];

const faqs = [
  {
    q: "What is Repairs & Other Services (ROS)?",
    a: "ROS is a local service for Great Barr (B42–B44) that helps residents post home jobs and receive offers from approved local providers. It’s built to make finding trusted help simpler and more transparent.",
  },
  {
    q: "Is it free to post a job?",
    a: "Yes. Customers can post jobs for free and compare offers from local providers before choosing who to hire.",
  },
  {
    q: "How are providers verified?",
    a: "Providers apply with their details, services, and areas. An admin reviews applications before a provider is approved to send offers on matching jobs.",
  },
  {
    q: "Which areas do you cover?",
    a: "The pilot covers Great Barr, Birmingham — postcodes B42, B43 and B44. We plan to expand after the pilot.",
  },
  {
    q: "What happens after I post a job?",
    a: "Your job appears to approved providers who match your category and area. They can send an offer. You review offers in your dashboard and choose the right provider.",
  },
  {
    q: "Can I leave a review or make a complaint?",
    a: "Yes. After a job is completed, you can leave a review from the job page. If something went wrong, you can make a complaint from your dashboard or the job page and our team will follow up.",
  },
  {
    q: "Do I need an account?",
    a: "You can browse the site as a guest, but you’ll need an account to post a job, send offers, message through the platform, or manage your dashboard.",
  },
  {
    q: "How do I become a provider?",
    a: "Create an account and complete the provider application with your services, areas, and details. Once approved, you can browse matching jobs and send offers.",
  },
];

export default function LandingPage() {
  return (
    <div className="ros-landing">
      {/* Hero */}
      <section className="relative overflow-hidden border-b" style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}>
        <div className="wrap relative">
          <div className="grid items-stretch md:grid-cols-[46%_54%]">
            <div className="relative z-10 pt-10 pb-8 md:border-r md:py-14 md:pr-10 lg:py-16" style={{ borderColor: "var(--color-line)" }}>
              <p className="pill mb-5">
                <MapPin className="h-3.5 w-3.5" style={{ color: "var(--color-forest)" }} />
                Great Barr · B42–B44
              </p>
              <h1 className="text-[40px] leading-[1.02] font-extrabold tracking-[-0.04em] sm:text-[48px] lg:text-[56px]">
                Local home help, <span className="mark">sorted properly</span>
              </h1>
              <p className="mt-5 max-w-[30em] text-[16.5px] leading-[1.6] md:text-[18px]" style={{ color: "var(--color-muted)" }}>
                Post a job in Great Barr and get offers from verified local providers. Compare, choose, and get it done — without the chasing.
              </p>
              <ul className="mt-6 grid gap-2.5 text-[15px] font-medium">
                {checks.map((check) => (
                  <li key={check} className="flex items-center gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full" style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}>
                      <Check className="h-3 w-3" strokeWidth={2.8} />
                    </span>
                    <span>{check}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
                <Link href="/post-job" className="btn btn-primary">Post a job</Link>
                <Link href="/search" className="btn btn-link">Find local help <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </div>
              <p className="mt-3 text-[12.5px]" style={{ color: "var(--color-muted)" }}>Free to post. No obligation to accept an offer.</p>
            </div>

            <div className="relative flex min-h-[420px] items-end justify-center pt-2 pb-8 sm:min-h-[500px] md:pl-8 md:pt-10 lg:min-h-[580px]" style={{ background: "var(--color-surface)" }}>
              <div className="relative w-full max-w-[520px] px-4">
                <div className="overflow-hidden rounded-[24px] border shadow-[0_30px_70px_-30px_rgba(28,30,29,0.35)]" style={{ borderColor: "var(--color-line)", background: "var(--color-surface)" }}>
                  <div className="relative aspect-[4/5] sm:aspect-[5/4]">
                    <Image
                      src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&q=80"
                      alt="Local tradesperson preparing tools for a home repair job"
                      fill
                      className="object-cover"
                      priority
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 rounded-[16px] border bg-white/95 p-4 shadow-lg backdrop-blur" style={{ borderColor: "var(--color-line)" }}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold tracking-[0.08em] uppercase" style={{ color: "var(--color-forest)" }}>New job posted</p>
                          <p className="mt-1 text-[15px] font-extrabold" style={{ color: "var(--color-ink)" }}>Kitchen tap repair needed</p>
                          <p className="mt-1 text-[12px]" style={{ color: "var(--color-muted)" }}>Great Barr, B43 · Plumbing</p>
                        </div>
                        <span className="rounded-full px-2.5 py-1 text-[10px] font-bold" style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}>3 offers</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="absolute -left-2 top-10 hidden rounded-full border bg-white px-3 py-2 text-[11px] font-semibold shadow-md sm:flex sm:items-center sm:gap-2" style={{ borderColor: "var(--color-line)", color: "var(--color-ink)" }}>
                  <span className="grid h-6 w-6 place-items-center rounded-full" style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}><BadgeCheck className="h-3.5 w-3.5" /></span>
                  Verified provider
                </div>
                <div className="absolute -right-2 bottom-28 hidden rounded-full border bg-white px-3 py-2 text-[11px] font-semibold shadow-md sm:flex sm:items-center sm:gap-2" style={{ borderColor: "var(--color-line)", color: "var(--color-ink)" }}>
                  <span className="grid h-6 w-6 place-items-center rounded-full" style={{ background: "var(--color-sun-soft)", color: "#7a5a00" }}><Star className="h-3.5 w-3.5" /></span>
                  Clear offers
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <div className="border-b py-4 md:py-5" style={{ borderColor: "var(--color-line)", background: "rgba(249,245,239,.7)" }}>
        <div className="wrap flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] font-medium" style={{ color: "var(--color-muted)" }}>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" style={{ color: "var(--color-forest)" }} />
            <b className="font-bold" style={{ color: "var(--color-ink)" }}>Approved providers</b> before they can offer
          </span>
          <span style={{ color: "var(--color-line-strong)" }} aria-hidden="true">|</span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="h-4 w-4" style={{ color: "var(--color-forest)" }} />
            Local pilot: <b className="font-bold" style={{ color: "var(--color-ink)" }}>Great Barr B42–B44</b>
          </span>
          <span style={{ color: "var(--color-line-strong)" }} aria-hidden="true">|</span>
          <a href={trustpilotUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 underline underline-offset-4" style={{ color: "var(--color-ink)" }}>
            <Star className="h-4 w-4" style={{ color: "var(--color-forest)" }} />
            {trustpilotScore ? <>Trustpilot <b className="font-bold">{trustpilotScore}</b></> : <>See us on Trustpilot</>}
          </a>
        </div>
      </div>
      {/* Problem */}
      <section className="border-b py-16 md:py-24" style={{ borderColor: "var(--color-line)", background: "var(--color-surface)" }}>
        <div className="wrap">
          <div className="mx-auto max-w-[740px] text-center">
            <span className="pill">The problem</span>
            <h2 className="mt-4 text-[30px] leading-[1.08] sm:text-[38px] lg:text-[44px]">
              Finding local help shouldn&apos;t feel like a gamble
            </h2>
            <p className="mx-auto mt-3 max-w-[560px] text-[15.5px] leading-relaxed md:text-[16.5px]" style={{ color: "var(--color-muted)" }}>
              When something needs fixing, you want someone reliable — not endless messages, guesswork, or no way to follow up.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
            {problems.map((problem) => {
              const Icon = problem.icon;
              return (
                <article key={problem.title} className="overflow-hidden rounded-[18px] border" style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}>
                  <div className="flex h-[180px] items-center justify-center border-b" style={{ borderColor: "var(--color-line)", background: "linear-gradient(180deg, var(--color-warm) 0%, var(--color-cream) 100%)" }}>
                    <div className="grid h-20 w-20 place-items-center rounded-[24px] border" style={{ borderColor: "var(--color-line)", background: "var(--color-surface)", color: "var(--color-forest)" }}>
                      <Icon className="h-9 w-9" strokeWidth={1.6} />
                    </div>
                  </div>
                  <div className="px-6 pt-5 pb-7">
                    <h3 className="text-[18px] leading-snug font-bold tracking-[-0.02em]">{problem.title}</h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--color-muted)" }}>{problem.body}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Solution */}
      <section className="overflow-hidden border-b pt-16 md:pt-24" style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}>
        <div className="wrap">
          <div className="mx-auto max-w-[760px] text-center">
            <span className="pill">The ROS way</span>
            <h2 className="mt-4 text-[32px] leading-[1.06] sm:text-[40px] lg:text-[48px]">
              One place to post, compare, and <span className="mark">choose with confidence</span>
            </h2>
            <p className="mx-auto mt-4 max-w-[640px] text-[15.5px] leading-relaxed md:text-[16.5px]" style={{ color: "var(--color-muted)" }}>
              ROS connects Great Barr residents with approved local providers. Post the job once, get clear offers, and keep everything in one place.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-[1040px] gap-4 pb-16 md:grid-cols-3 md:pb-24">
            {[
              { title: "Post once", body: "Describe the job, add your postcode, and publish it for local providers.", icon: Wrench },
              { title: "Compare offers", body: "See who’s interested, what they offer, and choose the best fit.", icon: MessageSquare },
              { title: "Stay supported", body: "Leave a review after completion, or make a complaint if something goes wrong.", icon: ShieldCheck },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-[18px] border p-6" style={{ borderColor: "var(--color-line)", background: "var(--color-surface)" }}>
                  <span className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-[20px] font-bold">{item.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--color-muted)" }}>{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-b" style={{ borderColor: "var(--color-line)", background: "var(--color-surface)" }}>
        <div className="wrap py-16 md:py-20">
          <div className="grid gap-5 md:grid-cols-[46%_54%] md:items-end">
            <div className="md:pr-10">
              <span className="pill">How it works</span>
              <h2 className="mt-4 max-w-[460px] text-[30px] leading-[1.06] sm:text-[38px] lg:text-[44px]">
                From job posted to job done
              </h2>
            </div>
            <div className="md:border-l md:pl-12 md:py-2" style={{ borderColor: "var(--color-line)" }}>
              <p className="max-w-[540px] text-[15.5px] leading-relaxed md:text-[16.5px]" style={{ color: "var(--color-muted)" }}>
                Simple for customers, clear for providers. No complicated process — just the details people need to get work done.
              </p>
            </div>
          </div>
        </div>

        {steps.map((step, index) => (
          <article key={step.pill} className="border-t" style={{ borderColor: "var(--color-line)", background: index % 2 === 0 ? "var(--color-cream)" : "var(--color-surface)" }}>
            <div className="wrap">
              <div className="grid md:grid-cols-[46%_54%]">
                <div className="flex items-center py-10 md:min-h-[260px] md:py-12 md:pr-12">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="pill">{step.pill}</span>
                      <span className="text-[11px] font-semibold tracking-wide" style={{ color: "var(--color-muted)" }}>0{index + 1} / 03</span>
                    </div>
                    <h3 className="mt-4 text-[25px] leading-[1.1] sm:text-[30px]">{step.title}</h3>
                    <p className="mt-2.5 max-w-[420px] text-[15px] leading-relaxed" style={{ color: "var(--color-muted)" }}>{step.body}</p>
                  </div>
                </div>
                <div className="relative min-h-[220px] border-t md:min-h-[260px] md:border-t-0 md:border-l" style={{ borderColor: "var(--color-line)" }}>
                  <div className="absolute inset-0 flex items-center justify-center p-8">
                    <div className="w-full max-w-[420px] rounded-[20px] border p-5 shadow-sm" style={{ borderColor: "var(--color-line)", background: "var(--color-surface)" }}>
                      {index === 0 && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: "var(--color-muted)" }}>New job</span><span className="rounded-full px-2 py-1 text-[10px] font-bold" style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}>B43</span></div>
                          <p className="text-[16px] font-extrabold">What do you need help with?</p>
                          <div className="rounded-xl border px-3 py-3 text-[13px]" style={{ borderColor: "var(--color-line)", color: "var(--color-muted)", background: "var(--color-cream)" }}>e.g. Fix leaking kitchen tap</div>
                          <div className="flex gap-2"><span className="rounded-full border px-3 py-1.5 text-[11px] font-semibold" style={{ borderColor: "var(--color-line)" }}>Plumbing</span><span className="rounded-full border px-3 py-1.5 text-[11px] font-semibold" style={{ borderColor: "var(--color-line)" }}>This week</span></div>
                        </div>
                      )}
                      {index === 1 && (
                        <div className="space-y-3">
                          <p className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: "var(--color-muted)" }}>Offers received</p>
                          {["Local Plumber", "Handy Home Services"].map((name, i) => (
                            <div key={name} className="flex items-center justify-between gap-3 rounded-xl border px-3 py-3" style={{ borderColor: "var(--color-line)", background: i === 0 ? "var(--color-cream)" : "transparent" }}>
                              <div className="flex items-center gap-3">
                                <span className="grid h-9 w-9 place-items-center rounded-full text-[11px] font-bold" style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}>{name.split(" ").map(w=>w[0]).slice(0,2).join("")}</span>
                                <div><p className="text-[13px] font-bold">{name}</p><p className="text-[11px]" style={{ color: "var(--color-muted)" }}>Verified provider · B42–B44</p></div>
                              </div>
                              <span className="text-[12px] font-bold" style={{ color: "var(--color-forest)" }}>{i === 0 ? "£45" : "£50"}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {index === 2 && (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}><Check className="h-4 w-4" /></span>
                            <p className="text-[15px] font-extrabold">Job completed</p>
                          </div>
                          <p className="text-[13px] leading-relaxed" style={{ color: "var(--color-muted)" }}>Leave feedback for the provider, or make a complaint if something wasn&apos;t right.</p>
                          <div className="flex gap-2">
                            <span className="rounded-lg px-3 py-2 text-[12px] font-semibold" style={{ background: "var(--color-forest)", color: "var(--color-surface)" }}>Leave a review</span>
                            <span className="rounded-lg border px-3 py-2 text-[12px] font-semibold" style={{ borderColor: "var(--color-line)" }}>Make a complaint</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>
      {/* Features / trust */}
      <section className="border-b py-16 md:py-24" style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}>
        <div className="wrap">
          <div className="grid gap-5 md:grid-cols-[46%_54%] md:items-end">
            <div className="md:pr-10">
              <span className="pill">Why ROS</span>
              <h2 className="mt-4 max-w-[460px] text-[30px] leading-[1.06] sm:text-[38px] lg:text-[44px]">
                Built for trust, not just listings
              </h2>
            </div>
            <div className="md:border-l md:pl-12 md:py-2" style={{ borderColor: "var(--color-line)" }}>
              <p className="max-w-[540px] text-[15.5px] leading-relaxed md:text-[16.5px]" style={{ color: "var(--color-muted)" }}>
                ROS is a local pilot for Great Barr. The goal is simple: make it easier for residents to find reliable help, and easier for good providers to get work.
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="rounded-[18px] border p-6" style={{ borderColor: "var(--color-line)", background: "var(--color-surface)" }}>
                  <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-[20px] font-bold">{feature.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--color-muted)" }}>{feature.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Reviews / Trustpilot */}
      <section id="reviews" className="border-b py-16 md:py-24" style={{ borderColor: "var(--color-line)", background: "var(--color-surface)" }}>
        <div className="wrap">
          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
            <div>
              <span className="pill">Reviews & trust</span>
              <h2 className="mt-4 text-[30px] leading-[1.06] sm:text-[38px] lg:text-[44px]">
                Real feedback matters
              </h2>
              <p className="mt-4 max-w-[520px] text-[15.5px] leading-relaxed md:text-[16.5px]" style={{ color: "var(--color-muted)" }}>
                We&apos;re building ROS around trust. Customers and providers can leave feedback after completed jobs, and you can always raise a complaint if something isn&apos;t right.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a href={trustpilotUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
                  See our Trustpilot page
                </a>
                <Link href="/contact" className="btn btn-outline">Make a complaint</Link>
              </div>
              <p className="mt-3 text-[12.5px]" style={{ color: "var(--color-muted)" }}>
                {trustpilotScore ? `Trustpilot score: ${trustpilotScore}.` : "Trustpilot score will appear here once configured."}
              </p>
            </div>

            <div className="grid gap-4">
              <div className="rounded-[18px] border p-6" style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}>
                <div className="flex items-center gap-2" style={{ color: "var(--color-forest)" }}>
                  {[0,1,2,3,4].map((i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                </div>
                <p className="mt-3 text-[16px] font-bold">No reviews yet</p>
                <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--color-muted)" }}>
                  This is a new local pilot. When customers and providers complete jobs and leave feedback, reviews will appear here. We don&apos;t show fake testimonials.
                </p>
              </div>
              <div className="rounded-[18px] border p-6" style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}>
                <p className="text-[16px] font-bold">Have an issue?</p>
                <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--color-muted)" }}>
                  You can make a complaint from your dashboard or contact the ROS team directly. We take reports seriously.
                </p>
                <Link href="/contact" className="mt-3 inline-flex items-center gap-2 text-[14px] font-semibold underline underline-offset-4" style={{ color: "var(--color-forest)" }}>
                  Contact support <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-b py-16 md:py-24" style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}>
        <div className="wrap">
          <div className="mb-9 grid gap-4 md:grid-cols-[46%_54%] md:items-end md:gap-10">
            <div>
              <span className="pill">FAQ</span>
              <h2 className="mt-4 max-w-[460px] text-[30px] leading-[1.07] sm:text-[38px] lg:text-[42px]">
                Questions people ask before getting started
              </h2>
            </div>
            <p className="max-w-[520px] text-[15px] leading-relaxed md:text-[16px]" style={{ color: "var(--color-muted)" }}>
              Clear answers about how ROS works, who it&apos;s for, and what to expect as a customer or provider.
            </p>
          </div>

          <RosFaq faqs={faqs} />

          <p className="mt-8 text-center text-[13px]" style={{ color: "var(--color-muted)" }}>
            Still have a question?{" "}
            <Link href="/contact" className="font-semibold underline underline-offset-4" style={{ color: "var(--color-ink)" }}>
              Contact the ROS team
            </Link>
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden py-16 md:py-24" style={{ background: "#1c1e1d", color: "#f9f5ef" }}>
        <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[720px] -translate-x-1/2 rounded-full blur-[90px]" style={{ background: "rgba(34,82,76,.5)" }} aria-hidden="true" />
        <div className="wrap relative">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10.5px] font-semibold tracking-wide uppercase" style={{ borderColor: "rgba(249,245,239,.15)", background: "rgba(249,245,239,.05)", color: "rgba(249,245,239,.75)" }}>
                Free to start
              </span>
              <h2 className="mt-4 max-w-[520px] text-[32px] leading-[1.05] sm:text-[40px] lg:text-[46px]" style={{ color: "#f9f5ef" }}>
                Need a job done in Great Barr? Start here.
              </h2>
              <p className="mt-4 max-w-[440px] text-[15px] leading-relaxed" style={{ color: "rgba(249,245,239,.72)" }}>
                Post your job for free and get offers from verified local providers. Or sign up as a provider and find work nearby.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/post-job" className="btn min-h-[50px] px-6" style={{ background: "#f9f5ef", color: "#1c1e1d" }}>Post a job</Link>
                <Link href="/register?role=provider" className="btn min-h-[50px] border px-6" style={{ borderColor: "rgba(249,245,239,.25)", color: "#f9f5ef", background: "transparent" }}>Become a provider</Link>
              </div>
              <p className="mt-3 text-[11.5px]" style={{ color: "rgba(249,245,239,.5)" }}>No credit card to start.</p>
            </div>

            <div className="relative mx-auto w-full max-w-[520px]">
              <div className="overflow-hidden rounded-[24px] border" style={{ borderColor: "rgba(249,245,239,.12)" }}>
                <div className="relative aspect-[5/4]">
                  <Image
                    src="https://images.unsplash.com/photo-1521207418485-99c705420785?auto=format&fit=crop&w=1200&q=80"
                    alt="A tidy home room after repair and maintenance work"
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 40vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-[14px] bg-white/95 p-3 backdrop-blur" style={{ color: "#1c1e1d" }}>
                    <div className="grid h-10 w-10 place-items-center rounded-full" style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}>
                      <Phone className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold">Local help, one message away</p>
                      <p className="text-[11px]" style={{ color: "#565b58" }}>Post a job and hear from providers in B42–B44.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
