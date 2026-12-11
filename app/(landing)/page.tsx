import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Calendar,
  Check,
  Clock3,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  Star,
  Wrench,
} from "lucide-react";
import { RosFaq } from "@/components/landing/ros-faq";
import { TrustpilotCard } from "@/components/landing/trustpilot";
import MagicBento from "@/components/ui/magic-bento";

const trustpilotUrl = process.env.NEXT_PUBLIC_TRUSTPILOT_URL ?? "https://uk.trustpilot.com/";
const trustpilotScore = process.env.NEXT_PUBLIC_TRUSTPILOT_SCORE;
// The TrustBox widget needs a business unit id. Without it the page falls back
// to a plain link so we never show an empty box or an invented score.
const trustpilotBusinessUnitId = process.env.NEXT_PUBLIC_TRUSTPILOT_BUSINESS_UNIT_ID ?? null;
const trustpilotTemplateId = process.env.NEXT_PUBLIC_TRUSTPILOT_TEMPLATE_ID ?? null;

const trustPoints = [
  {
    Icon: BadgeCheck,
    title: "Providers are approved before they can send offers",
    body: "Every provider applies with their details, services and areas. An admin reviews the application first.",
  },
  {
    Icon: Star,
    title: "Ratings and reviews after every completed job",
    body: "Customers and providers rate each other, so a rating always belongs to real work on ROS.",
  },
  {
    Icon: ShieldCheck,
    title: "Report anything that goes wrong",
    body: "A job, an offer or a provider can be reported from the page, and the ROS team reviews every report.",
  },
];

const checks = [
  "Verified local providers in Glasgow’s West End",
  "Clear offers, no hidden fees",
  "Free for customers to post jobs",
];

const problems = [
  {
    title: "Hard to know who to trust",
    body: "You ask around, scroll listings, and still don't know who will turn up or do the job properly.",
    visual: "trust",
  },
  {
    title: "Chasing quotes wastes time",
    body: "Messages, missed calls, vague prices. A simple job can take longer to arrange than to finish.",
    visual: "quotes",
  },
  {
    title: "No clear record when things go wrong",
    body: "Without a proper trail, it's hard to compare offers, follow up, or get help if something isn't right.",
    visual: "record",
  },
] as const;

const steps = [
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
] as const;

const promises = [
  { icon: ShieldCheck, label: "Providers checked before approval" },
  { icon: MapPin, label: "Local-first: Glasgow’s West End postcodes" },
  { icon: MessageSquare, label: "Clear offers in one dashboard" },
  { icon: BadgeCheck, label: "Reviews & complaints when needed" },
];


const faqs = [
  { q: "What is Repairs & Other Services (ROS)?", a: "ROS is a local service for Glasgow’s West End that helps residents post home jobs and receive offers from approved local providers. It’s built to make finding trusted help simpler and more transparent." },
  { q: "Is it free to post a job?", a: "Yes. Customers can post jobs for free and compare offers from local providers before choosing who to hire." },
  { q: "How are providers verified?", a: "Providers apply with their details, services, and areas. An admin reviews applications before a provider is approved to send offers on matching jobs." },
  { q: "Which areas do you cover?", a: "The pilot covers Glasgow’s West End and selected nearby areas. We work by postcode district and will expand after the pilot." },
  { q: "What happens after I post a job?", a: "Your job appears to approved providers who match your category and area. They can send an offer. You review offers in your dashboard and choose the right provider." },
  { q: "Can I leave a review or make a complaint?", a: "Yes. After a job is completed, you can leave a review from the job page. If something went wrong, you can make a complaint from your dashboard or the job page and our team will follow up." },
  { q: "Do I need an account?", a: "You can browse the site as a guest. Find local help, read provider profiles and join the conversation in the community all work without an account. You’ll need one to post a job, send an offer, message through the platform, or manage your dashboard." },
  { q: "How do I become a provider?", a: "Create an account and complete the provider application with your services, areas, and details. Once approved, you can browse matching jobs and send offers." },
];

function PhoneFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`phone ${className}`}>
      <div className="phone-screen">{children}</div>
    </div>
  );
}
function StatusBar({ time = "9:41" }: { time?: string }) {
  return (
    <div className="statusbar">
      <span>{time}</span>
      <span className="island" />
      <span className="status-icons">
        <span className="signal" aria-hidden="true"><i /><i /><i /><i /></span>
        <span className="wifi" aria-hidden="true" />
        <span className="battery" aria-hidden="true" />
      </span>
    </div>
  );
}
function PhoneUrl({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 pb-2 pt-1">
      <div className="mx-auto flex items-center justify-center gap-1.5 rounded-full bg-[#f4efe6] px-3 py-1.5 text-[9px] font-medium text-[#565b58]">
        <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none"><path d="M7 10V7a5 5 0 0 1 10 0v3" stroke="currentColor" strokeWidth="1.8"/><rect x="5" y="10" width="14" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.8"/></svg>
        <span className="truncate">{children}</span>
      </div>
    </div>
  );
}

function JobCardMock() {
  return (
    <div className="flex-1 overflow-hidden bg-[#fffcf7] px-2 pt-2">
      <div className="overflow-hidden rounded-[18px] border border-[#e7e0d5] bg-white shadow-sm">
        <div className="relative h-[170px]">
          <Image src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80" alt="Home repair tools" fill className="object-cover" sizes="300px" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1c1e1d]/70 via-transparent to-transparent" />
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2 py-1 text-[7px] font-extrabold tracking-[0.14em] text-[#22524c]">ROS JOB</span>
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <p className="text-[18px] leading-tight font-extrabold">Kitchen tap repair</p>
            <p className="mt-1 text-[9px] text-white/80">Plumbing · West End, G12</p>
          </div>
        </div>
        <div className="p-3">
          <div className="flex items-center justify-between">
            <span className="text-[8px] font-bold tracking-[0.1em] text-[#22524c]">POSTED TODAY</span>
            <span className="text-[8px] text-[#565b58]">3 offers</span>
          </div>
          <div className="mt-2 space-y-1.5">
            {[
              { icon: MapPin, value: "G12 · West End" },
              { icon: Clock3, value: "This week" },
              { icon: MessageSquare, value: "Clear offers from verified providers" },
            ].map(({ icon: Icon, value }) => (
              <div key={value} className="flex items-center gap-1.5 text-[8px] text-[#565b58]">
                <Icon className="h-2.5 w-2.5 text-[#22524c]" />
                {value}
              </div>
            ))}
          </div>
          <span className="mt-3 flex items-center justify-center gap-1 rounded-md bg-[#22524c] py-2 text-[8.5px] font-bold text-white">
            <ArrowUpRight className="h-2.5 w-2.5" /> View offers
          </span>
        </div>
      </div>
    </div>
  );
}

function MiniVisual({ kind }: { kind: "trust" | "quotes" | "record" }) {
  return (
    <div className="overflow-hidden rounded-[22px] border-[6px] border-[#1c1e1d] bg-[#fffcf7]">
      <div className="flex items-center justify-center gap-1 bg-[#fffcf7] pt-2 pb-1">
        <span className="text-[8px] font-bold">9:41</span>
        <span className="h-2.5 w-12 rounded-full bg-[#1c1e1d]" />
        <span className="flex gap-[2px]"><i className="block h-1 w-1 rounded-full bg-[#1c1e1d]/60" /><i className="block h-1 w-1 rounded-full bg-[#1c1e1d]/60" /><i className="block h-1 w-1 rounded-full bg-[#1c1e1d]/60" /></span>
      </div>
      <div className="flex items-center gap-2 border-b border-[#e7e0d5] px-3 py-2">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-[#f4efe6] text-[8px] font-bold">R</span>
        <span className="min-w-0"><b className="block truncate text-[10px] leading-tight font-bold">{kind === "trust" ? "Local search" : kind === "quotes" ? "Messages" : "Job history"}</b><small className="block truncate text-[8px] leading-tight text-[#565b58]">West End</small></span>
      </div>
      <div className="space-y-2 p-3">
        {kind === "trust" && (<>
          <p className="w-[82%] rounded-[10px] rounded-tl-[3px] bg-[#f4efe6] px-2.5 py-2 text-[9px] leading-snug">Need a plumber in G12 today. Any recommendations?</p>
          <p className="ml-auto w-[84%] rounded-[10px] rounded-tr-[3px] bg-[#22524c] px-2.5 py-2 text-[9px] leading-snug text-white">Try this number… not sure if they&apos;re available.</p>
          <p className="flex items-center gap-1 pl-1 text-[8px] text-[#565b58]"><Search className="h-2.5 w-2.5" /> Still guessing who to trust</p>
        </>)}
        {kind === "quotes" && (<>
          <p className="w-[80%] rounded-[10px] rounded-tl-[3px] bg-[#f4efe6] px-2.5 py-2 text-[9px] leading-snug">Can you give me a price for the tap?</p>
          <p className="ml-auto w-[72%] rounded-[10px] rounded-tr-[3px] bg-white border border-[#e7e0d5] px-2.5 py-2 text-[9px] leading-snug">I&apos;ll let you know later…</p>
          <p className="w-[68%] rounded-[10px] rounded-tl-[3px] bg-[#f4efe6] px-2.5 py-2 text-[9px] leading-snug">Any update?</p>
          <p className="flex items-center gap-1 pl-1 text-[8px] text-[#565b58]"><Clock3 className="h-2.5 w-2.5" /> Chasing replies</p>
        </>)}
        {kind === "record" && (<>
          <div className="rounded-[10px] border border-[#e7e0d5] bg-white p-2.5">
            <p className="text-[9px] font-bold">Kitchen tap repair</p>
            <p className="mt-1 text-[8px] text-[#565b58]">Who came? What was agreed?</p>
            <div className="mt-2 space-y-1"><span className="block h-[3px] w-[70%] rounded bg-[#e7e0d5]" /><span className="block h-[3px] w-[45%] rounded bg-[#e7e0d5]" /></div>
          </div>
          <p className="flex items-center gap-1 pl-1 text-[8px] text-[#565b58]"><ShieldCheck className="h-2.5 w-2.5" /> No clear trail</p>
        </>)}
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="ros-landing">
      {/* Hero */}
      <section id="top" className="relative overflow-hidden border-b" style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}>
        <div className="wrap relative">
          <div className="grid items-stretch md:grid-cols-[46%_54%]">
            <div className="relative z-10 pt-10 pb-3 md:border-r md:py-12 md:pr-10 lg:py-14" style={{ borderColor: "var(--color-line)" }}>
              <p className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-[#e7e0d5] bg-[#fffcf7]/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#565b58]">
                <MapPin className="h-3.5 w-3.5 text-[#22524c]" />
                Glasgow’s West End
              </p>
              <h1 className="text-[40px] leading-[1.02] font-extrabold tracking-[-0.04em] sm:text-[48px] lg:text-[52px] xl:text-[58px]">
                Local home help, <span className="mark">sorted properly</span>
              </h1>
              <p className="mt-5 max-w-[30em] text-[16.5px] leading-[1.55] text-[#565b58] md:text-[18px]">
                Post a job in Glasgow’s West End and get offers from verified local providers. Compare, choose, and get it done — without the chasing.
              </p>
              <ul className="mt-6 grid gap-2.5 text-[15px] font-medium">
                {checks.map((check) => (
                  <li key={check} className="flex items-center gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#dcf4f1] text-[#22524c]">
                      <Check className="h-3 w-3" strokeWidth={2.8} />
                    </span>
                    <span>{check}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
                <Link href="/post-job" className="btn btn-primary">Post a job</Link>
                <Link href="/search" className="btn btn-link">Find local help</Link>
              </div>
              <p className="mt-3 text-[12.5px] text-[#565b58]">Free to post. No obligation to accept an offer.</p>
            </div>

            <div className="relative flex min-h-[470px] items-end justify-center pt-2 pb-8 sm:min-h-[540px] md:bg-[#fffcf7] md:pl-8 md:pt-10 lg:min-h-[600px]">
              <div className="relative w-[266px] min-[360px]:w-[280px] min-[400px]:w-[292px] sm:w-[304px] lg:w-[312px]">
                <PhoneFrame className="h-[440px] min-[360px]:h-[458px] min-[400px]:h-[478px] sm:h-[505px] lg:h-[548px]">
                  <StatusBar time="9:41" />
                  <PhoneUrl>hireros.com</PhoneUrl>
                  <JobCardMock />
                </PhoneFrame>

                <div className="absolute -top-3 left-1/2 z-20 w-[232px] -translate-x-1/2 rounded-[14px] border border-[#e7e0d5] bg-white p-2.5 shadow-[0_18px_40px_-18px_rgba(28,30,29,0.4)] sm:-left-[110px] sm:translate-x-0">
                  <div className="flex items-center gap-2.5">
                    <span className="relative shrink-0">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#dcf4f1] text-[10px] font-bold text-[#22524c]">JB</span>
                      <span className="absolute -right-1 -bottom-1 grid h-[15px] w-[15px] place-items-center rounded-full border-2 border-white bg-[#22524c]">
                        <Check className="h-2 w-2 text-white" strokeWidth={3} />
                      </span>
                    </span>
                    <span className="min-w-0">
                      <b className="block text-[12px] leading-tight font-bold text-[#1c1e1d]">Offer received</b>
                      <small className="block truncate text-[10px] leading-tight text-[#565b58]">Verified provider · West End postcodes</small>
                    </span>
                  </div>
                </div>

                <div className="absolute top-[168px] -left-[104px] z-20 hidden w-[190px] flex-col gap-2 sm:flex">
                  {[
                    { icon: MapPin, value: "West End, G12" },
                    { icon: Wrench, value: "Plumbing repair" },
                    { icon: MessageSquare, value: "3 offers received" },
                  ].map(({ icon: Icon, value }) => (
                    <span key={value} className="flex items-center gap-2 rounded-full border border-[#e7e0d5] bg-white/95 py-1.5 pr-3 pl-1.5 text-[10.5px] font-medium text-[#1c1e1d] shadow-[0_10px_24px_-14px_rgba(28,30,29,0.4)]">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-[#dcf4f1] text-[#22524c]">
                        <Icon className="h-2.5 w-2.5" />
                      </span>
                      {value}
                    </span>
                  ))}
                </div>

                <div className="absolute -right-[118px] bottom-4 z-20 hidden w-[152px] rounded-[16px] border border-[#e7e0d5] bg-white p-3 text-center shadow-[0_22px_50px_-22px_rgba(28,30,29,0.45)] lg:block">
                  <span className="mx-auto mb-1.5 block h-1 w-7 rounded-full bg-[#cfcaba]" />
                  <b className="block text-[17px] leading-tight font-semibold text-[#1c1e1d]" style={{ fontFamily: "ui-serif, Georgia, serif" }}>Scan &amp; find local help</b>
                  <div className="mx-auto mt-2 grid h-[88px] w-[88px] place-items-center rounded-lg border border-[#e7e0d5] bg-[#f9f5ef] p-2">
                    <div className="grid h-full w-full place-items-center rounded bg-white text-[#22524c]">
                      <Search className="h-8 w-8" />
                    </div>
                  </div>
                  <small className="mt-1.5 block text-[9px] font-semibold text-[#565b58]">ros.co.uk</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <div className="border-b border-[#e7e0d5] bg-[#f9f5ef]/70 py-4 md:py-5">
        <div className="wrap flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[12px] font-medium text-[#565b58]">
          <span className="inline-flex items-center gap-1.5">
            <span className="grid h-5 w-5 place-items-center rounded-md bg-[#22524c] text-[#fffcf7]"><ShieldCheck className="h-3 w-3" /></span>
            <b className="font-extrabold text-[#1c1e1d]">ROS</b> <span>Verified local providers</span>
          </span>
          <span className="text-[#cfcaba]" aria-hidden="true">|</span>
          <span className="inline-flex items-center gap-2">
            <Star className="h-3.5 w-3.5 fill-[#22524c] text-[#22524c]" />
            {trustpilotScore ? <>Rated <b className="font-bold text-[#1c1e1d]">{trustpilotScore}</b> on Trustpilot</> : <>Building trust in <b className="font-bold text-[#1c1e1d]">Glasgow’s West End</b></>}
          </span>
          <span className="text-[#cfcaba]" aria-hidden="true">|</span>
          <a href="#trust" className="font-semibold text-[#1c1e1d] underline underline-offset-4">How we keep trust</a>
        </div>
      </div>
      {/* Problem */}
      <section id="problem" className="border-b border-[#e7e0d5] bg-[#fffcf7] py-16 md:py-24">
        <div className="wrap">
          <div className="mx-auto max-w-[740px] text-center">
            <span className="pill">The local problem</span>
            <h2 className="mt-4 text-[30px] leading-[1.08] sm:text-[38px] lg:text-[44px]">
              Finding local help shouldn&apos;t feel like a gamble
            </h2>
            <p className="mx-auto mt-3 max-w-[540px] text-[15.5px] leading-relaxed text-[#565b58] md:text-[16.5px]">
              When something needs fixing, you want someone reliable — not endless messages, guesswork, or no way to follow up.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
            {problems.map((problem, index) => (
              <article key={problem.title} className="overflow-hidden rounded-[18px] border border-[#e7e0d5] bg-[#f9f5ef]" style={{ animationDelay: `${index * 80}ms` }}>
                <div className="relative h-[216px] overflow-hidden border-b border-[#e7e0d5]">
                  <div className="absolute top-4 left-1/2 w-[238px] -translate-x-1/2">
                    <MiniVisual kind={problem.visual} />
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#f9f5ef] to-transparent" />
                </div>
                <div className="px-6 pt-5 pb-7">
                  <h3 className="text-[18px] leading-snug font-bold tracking-[-0.02em]">{problem.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[#565b58]">{problem.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Solution */}
      <section id="solution" className="overflow-hidden border-b border-[#e7e0d5] bg-[#f9f5ef] pt-16 md:pt-24">
        <div className="wrap">
          <div className="mx-auto max-w-[720px] text-center">
            <h2 className="text-[32px] leading-[1.06] sm:text-[40px] lg:text-[48px]">
              One place to post, compare, and <span className="mark">choose with confidence</span>
            </h2>
            <p className="mx-auto mt-4 max-w-[620px] text-[15.5px] leading-relaxed text-[#565b58] md:text-[16.5px]">
              ROS puts your job, local offers, and messages in one place. Post once, hear from approved providers, and pick the right person for the work.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-[1020px] gap-4 pb-10 md:grid-cols-3 md:gap-6 md:pb-16">
            {[
              { title: "Post it", label: "Your job", img: "https://images.unsplash.com/photo-1523413651479-597eb2da0ad6?auto=format&fit=crop&w=900&q=80", text: "Describe the job and your West End postcodes postcode." },
              { title: "Compare it", label: "Offers", img: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=900&q=80", text: "Get clear offers from verified local providers." },
              { title: "Choose it", label: "Done", img: "https://images.unsplash.com/photo-1521207418485-99c705420785?auto=format&fit=crop&w=900&q=80", text: "Pick the right person and keep a clear record." },
            ].map((card) => (
              <div key={card.title} className="rounded-[22px] border border-[#e7e0d5] bg-[#fffcf7] p-3 shadow-[0_18px_40px_-26px_rgba(28,30,29,0.25)]">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[16px]">
                  <Image src={card.img} alt={card.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 33vw" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1c1e1d]/60 via-transparent to-transparent" />
                  <div className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[9px] font-bold tracking-[0.08em] text-[#22524c] uppercase">{card.label}</div>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <p className="text-[22px] font-extrabold tracking-[-0.03em]">{card.title}</p>
                    <p className="mt-1 text-[12px] text-white/85">{card.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* How it works */}
      <section id="how-it-works" className="relative">
        <div className="border-b border-[#e7e0d5] bg-[#f9f5ef]">
          <div className="wrap">
            <div className="grid gap-5 py-14 md:grid-cols-[46%_54%] md:items-end md:py-20 lg:py-24">
              <div className="md:pr-10">
                <span className="pill">How it works</span>
                <h2 className="mt-4 max-w-[460px] text-[30px] leading-[1.06] sm:text-[38px] lg:text-[44px]">
                  From job posted to job done
                </h2>
              </div>
              <div className="md:border-l md:border-[#e7e0d5] md:bg-[#fffcf7] md:py-2 md:pl-12">
                <p className="max-w-[540px] text-[15.5px] leading-relaxed text-[#565b58] md:text-[16.5px]">
                  Simple for customers, clear for providers. No complicated process — just the details people need to get work done.
                </p>
              </div>
            </div>
          </div>
        </div>

        {steps.map((step, index) => (
          <article key={step.pill} className="border-t border-[#e7e0d5] bg-[#f9f5ef]">
            <div className="wrap">
              <div className="grid md:grid-cols-[46%_54%]">
                <div className="flex items-center py-9 md:min-h-[380px] md:py-12 md:pr-12">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="pill">{step.pill}</span>
                      <span className="text-[11px] font-semibold tracking-wide text-[#565b58]">0{index + 1} / 03</span>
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
                      <div className="p-4 sm:p-5">
                        {step.kind === "post" && (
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
                        {step.kind === "offers" && (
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
                        {step.kind === "done" && (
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
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Promise strip */}
      <div className="border-y border-[#e7e0d5] bg-[#fffcf7]">
        <div className="wrap grid gap-4 py-5 sm:grid-cols-2 lg:grid-cols-4">
          {promises.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-3 text-[13px] font-medium text-[#1c1e1d]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#dcf4f1] text-[#22524c]"><Icon className="h-4 w-4" /></span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
      {/* Example cards / showcase */}
      <section className="border-b border-[#e7e0d5] bg-[#f9f5ef] py-16 md:py-24 overflow-hidden">
        <div className="wrap">
          <div className="mx-auto max-w-[760px] text-center">
            <span className="pill">Made for real local jobs</span>
            <h2 className="mt-4 text-[30px] leading-[1.08] sm:text-[38px] lg:text-[44px]">
              A few ways people use <span className="mark">ROS</span>
            </h2>
            <p className="mx-auto mt-3 max-w-[560px] text-[15.5px] leading-relaxed text-[#565b58] md:text-[16.5px]">
              From quick fixes to bigger home jobs — post what you need, see who&apos;s nearby, and choose with confidence. Here are a few examples.
            </p>
          </div>
        </div>

        <div className="mt-10 flex gap-5 overflow-x-auto px-6 pb-4 md:px-10 lg:px-[max(24px,calc((100vw-1220px)/2))] snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Card 1: Provider profile */}
          <article className="snap-center shrink-0 w-[290px] sm:w-[320px] rounded-[24px] border border-[#e7e0d5] bg-white p-4 shadow-[0_20px_50px_-28px_rgba(28,30,29,0.35)]">
            <p className="mb-3 text-[10px] font-bold tracking-[0.14em] text-[#565b58] uppercase">Example: a plumber</p>
            <div className="overflow-hidden rounded-[18px] border border-[#d8e7e3] bg-[#f7fbfa]">
              <div className="relative h-44">
                <Image src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80" alt="Plumber at work" fill className="object-cover" sizes="320px" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1c1e1d]/75 via-[#1c1e1d]/10 to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[8px] font-extrabold tracking-[0.12em] text-[#22524c]">VERIFIED PROVIDER</span>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="text-[24px] leading-none font-extrabold tracking-[-0.03em]">Jamal Brown</p>
                  <p className="mt-1 text-[10px] text-white/85">Plumber · West End, G12</p>
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#dcf4f1] px-2 py-1 text-[8px] font-bold text-[#22524c]"><BadgeCheck className="h-2.5 w-2.5" /> Approved</span>
                  <span className="text-[9px] text-[#565b58]">West End postcodes</span>
                </div>
                <div className="mt-3 space-y-2 text-[10px] text-[#565b58]">
                  <div className="flex items-center gap-2"><Wrench className="h-3 w-3 text-[#22524c]" /> Taps, leaks, radiators</div>
                  <div className="flex items-center gap-2"><Clock3 className="h-3 w-3 text-[#22524c]" /> Usually replies same day</div>
                </div>
                <div className="mt-4 flex gap-2">
                  <span className="flex-1 rounded-lg bg-[#22524c] py-2 text-center text-[9px] font-bold text-white">View profile</span>
                  <span className="rounded-lg border border-[#e7e0d5] px-3 py-2 text-[9px] font-bold text-[#1c1e1d]">Save</span>
                </div>
              </div>
            </div>
          </article>

          {/* Card 2: Job post */}
          <article className="snap-center shrink-0 w-[290px] sm:w-[320px] rounded-[24px] border border-[#e7e0d5] bg-white p-4 shadow-[0_20px_50px_-28px_rgba(28,30,29,0.35)]">
            <p className="mb-3 text-[10px] font-bold tracking-[0.14em] text-[#565b58] uppercase">Example: a job post</p>
            <div className="overflow-hidden rounded-[18px] border border-[#e7e0d5] bg-[#fffcf7] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex rounded-full bg-[#fff1df] px-2 py-1 text-[8px] font-bold text-[#a24a18]">NEW JOB</span>
                  <h3 className="mt-2 text-[20px] leading-tight font-extrabold tracking-[-0.02em] text-[#1c1e1d]">Fence panel replacement</h3>
                  <p className="mt-1 text-[10px] text-[#565b58]">Gardening / outdoor · G11</p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#dcf4f1] text-[#22524c]"><MapPin className="h-4 w-4" /></span>
              </div>
              <div className="relative mt-4 h-36 overflow-hidden rounded-xl">
                <Image src="https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80" alt="Garden fence" fill className="object-cover" sizes="320px" />
              </div>
              <div className="mt-4 space-y-2 text-[10px] text-[#565b58]">
                <div className="flex items-center gap-2"><Calendar className="h-3 w-3 text-[#22524c]" /> Flexible this weekend</div>
                <div className="flex items-center gap-2"><MessageSquare className="h-3 w-3 text-[#22524c]" /> 2 offers so far</div>
              </div>
              <div className="mt-4 rounded-xl bg-[#f4efe6] p-3">
                <p className="text-[9px] leading-relaxed text-[#565b58]">“Two panels blown down after wind. Need someone local who can supply and fit.”</p>
              </div>
            </div>
          </article>

          {/* Card 3: Offer comparison */}
          <article className="snap-center shrink-0 w-[290px] sm:w-[320px] rounded-[24px] border border-[#e7e0d5] bg-white p-4 shadow-[0_20px_50px_-28px_rgba(28,30,29,0.35)]">
            <p className="mb-3 text-[10px] font-bold tracking-[0.14em] text-[#565b58] uppercase">Example: compare offers</p>
            <div className="overflow-hidden rounded-[18px] border border-[#e7e0d5] bg-[#fffcf7] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[18px] font-extrabold tracking-[-0.02em]">Kitchen tap repair</h3>
                  <p className="text-[9px] text-[#565b58]">You posted this job · G12</p>
                </div>
                <span className="rounded-full bg-[#dcf4f1] px-2 py-1 text-[8px] font-bold text-[#22524c]">3 offers</span>
              </div>
              <div className="mt-4 space-y-2.5">
                {[
                  { name: "A. Khan", trade: "Plumbing", price: "£45", pick: true },
                  { name: "HomeFix Local", trade: "Handyman", price: "£55", pick: false },
                  { name: "M. Lewis", trade: "Plumbing", price: "£48", pick: false },
                ].map((o) => (
                  <div key={o.name} className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${o.pick ? "border-[#8ddbd2] bg-[#f3fbfa]" : "border-[#e7e0d5] bg-white"}`}>
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#f4efe6] text-[9px] font-bold text-[#22524c]">{o.name.split(" ").map(w=>w[0]).slice(0,2).join("")}</span>
                      <div><p className="text-[10px] font-bold">{o.name}</p><p className="text-[8px] text-[#565b58]">{o.trade} · Verified</p></div>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-extrabold text-[#1c1e1d]">{o.price}</p>
                      {o.pick && <p className="text-[7px] font-bold text-[#22524c]">BEST MATCH</p>}
                    </div>
                  </div>
                ))}
              </div>
              <button type="button" className="mt-4 w-full rounded-lg bg-[#22524c] py-2.5 text-[9px] font-bold text-white">Accept offer</button>
            </div>
          </article>

          {/* Card 4: Review / completed */}
          <article className="snap-center shrink-0 w-[290px] sm:w-[320px] rounded-[24px] border border-[#e7e0d5] bg-white p-4 shadow-[0_20px_50px_-28px_rgba(28,30,29,0.35)]">
            <p className="mb-3 text-[10px] font-bold tracking-[0.14em] text-[#565b58] uppercase">Example: after the job</p>
            <div className="overflow-hidden rounded-[18px] bg-[#22524c] p-5 text-white">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15"><Check className="h-4 w-4" /></span>
                <div>
                  <p className="text-[10px] font-bold tracking-[0.08em] text-[#cfe9e5] uppercase">Job completed</p>
                  <p className="text-[18px] font-extrabold tracking-[-0.02em]">Bathroom seal fixed</p>
                </div>
              </div>
              <div className="mt-5 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <div className="flex gap-1">{[1,2,3,4,5].map(i => <Star key={i} className="h-4 w-4 fill-[#f6d46a] text-[#f6d46a]" />)}</div>
                <p className="mt-3 text-[12px] leading-relaxed text-white/90">“Arrived on time, explained the issue clearly, and left everything tidy. Would use again.”</p>
                <p className="mt-3 text-[9px] font-semibold text-[#cfe9e5]">— Customer in G12 · West End</p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <span className="rounded-lg bg-white py-2.5 text-center text-[9px] font-bold text-[#22524c]">Leave a review</span>
                <span className="rounded-lg border border-white/25 py-2.5 text-center text-[9px] font-bold text-white">Make a complaint</span>
              </div>
            </div>
          </article>

          {/* Card 5: Cleaner / quick service */}
          <article className="snap-center shrink-0 w-[290px] sm:w-[320px] rounded-[24px] border border-[#e7e0d5] bg-white p-4 shadow-[0_20px_50px_-28px_rgba(28,30,29,0.35)]">
            <p className="mb-3 text-[10px] font-bold tracking-[0.14em] text-[#565b58] uppercase">Example: a cleaner</p>
            <div className="overflow-hidden rounded-[18px] border border-[#e7e0d5] bg-[#fffcf7]">
              <div className="grid grid-cols-2 gap-1 p-1">
                <div className="relative h-36 overflow-hidden rounded-l-[14px]">
                  <Image src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=700&q=80" alt="Clean home" fill className="object-cover" sizes="160px" />
                </div>
                <div className="grid gap-1">
                  <div className="relative overflow-hidden rounded-tr-[14px]"><Image src="https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=500&q=80" alt="Cleaning supplies" fill className="object-cover" sizes="160px" /></div>
                  <div className="relative overflow-hidden"><Image src="https://images.unsplash.com/photo-1628177142898-93e36e4e3a50?auto=format&fit=crop&w=500&q=80" alt="Tidy room" fill className="object-cover" sizes="160px" /></div>
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[18px] font-extrabold tracking-[-0.02em]">Sparkle &amp; Sort</h3>
                  <span className="rounded-full bg-[#f4efe6] px-2 py-1 text-[8px] font-bold text-[#565b58]">CLEANING</span>
                </div>
                <p className="mt-1 text-[10px] text-[#565b58]">End-of-tenancy &amp; regular cleans · G12</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {["Deep clean", "Kitchen", "Bathrooms"].map(t => <span key={t} className="rounded-full border border-[#e7e0d5] px-2 py-1 text-[8px] font-medium text-[#565b58]">{t}</span>)}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[9px] text-[#565b58]"><MapPin className="h-3 w-3 text-[#22524c]" /> Glasgow West End</span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#22524c] px-3 py-2 text-[9px] font-bold text-white">Request a quote <ArrowUpRight className="h-3 w-3" /></span>
                </div>
              </div>
            </div>
          </article>

          {/* Card 6: Electrician / emergency */}
          <article className="snap-center shrink-0 w-[290px] sm:w-[320px] rounded-[24px] border border-[#e7e0d5] bg-white p-4 shadow-[0_20px_50px_-28px_rgba(28,30,29,0.35)]">
            <p className="mb-3 text-[10px] font-bold tracking-[0.14em] text-[#565b58] uppercase">Example: an electrician</p>
            <div className="overflow-hidden rounded-[18px] border border-[#e7e0d5] bg-[#1c1e1d] text-white">
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[9px] font-bold tracking-[0.16em] text-[#8ddbd2] uppercase">BELL FIX ELECTRICAL</p>
                    <h3 className="mt-2 text-[26px] leading-none font-extrabold tracking-[-0.03em]">Marcus Bell</h3>
                    <p className="mt-2 text-[10px] text-white/70">Electrician · Glasgow West End &amp; nearby</p>
                  </div>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#8ddbd2] text-[#1c1e1d] font-extrabold text-[14px]">M</span>
                </div>
                <div className="mt-5 space-y-3 text-[10px]">
                  <div className="flex items-center gap-3 text-white/85"><Phone className="h-3.5 w-3.5 text-[#8ddbd2]" /> Quick response for urgent jobs</div>
                  <div className="flex items-center gap-3 text-white/85"><Mail className="h-3.5 w-3.5 text-[#8ddbd2]" /> Clear written offers</div>
                  <div className="flex items-center gap-3 text-white/85"><MapPin className="h-3.5 w-3.5 text-[#8ddbd2]" /> West End postcode districts</div>
                </div>
                <div className="mt-5 rounded-xl bg-white/8 p-3 ring-1 ring-white/10">
                  <p className="text-[8px] font-bold tracking-[0.12em] text-[#8ddbd2] uppercase">Services</p>
                  <p className="mt-1 text-[10px] text-white/80">Sockets · lighting · fault finding · EV charger installs</p>
                </div>
                <div className="mt-5 flex gap-2">
                  <span className="flex-1 rounded-lg bg-[#8ddbd2] py-2.5 text-center text-[9px] font-bold text-[#1c1e1d]">Request a quote</span>
                  <span className="rounded-lg border border-white/20 px-3 py-2.5 text-[9px] font-bold">Save</span>
                </div>
              </div>
            </div>
          </article>
        </div>

        <div className="wrap mt-6 flex items-center justify-center gap-2 text-[12px] text-[#565b58]">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#22524c]" />
          <span>Scroll to see more examples — real local services in Glasgow’s West End.</span>
        </div>
      </section>

      {/* Features */}
      <section className="border-b border-[#e7e0d5] bg-[#fffcf7] py-16 md:py-24">
        <div className="wrap">
          <div className="mx-auto max-w-[720px] text-center">
            <span className="pill">Why ROS</span>
            <h2 className="mt-4 text-[30px] leading-[1.08] sm:text-[38px] lg:text-[44px]">
              Built to make local help feel <span className="mark">simple</span>
            </h2>
            <p className="mx-auto mt-3 max-w-[560px] text-[15.5px] leading-relaxed text-[#565b58] md:text-[16.5px]">
              Everything you need to post a job, find the right person, and keep things clear from start to finish.
            </p>
          </div>

          <div className="mt-10">
            <MagicBento
              theme="light"
              glowColor="#22524c"
              columns={4}
              rowHeight={220}
              gap={14}
              radius={24}
              enableBorderGlow
              enableSpotlight
              spotlightRadius={280}
              clickEffect
              textAutoHide={false}
              items={[
                {
                  label: "Post once",
                  title: "Post the job once",
                  description: "Describe what needs doing, add photos and your postcode. Local providers who match can respond.",
                  icon: <Wrench className="h-4 w-4" />,
                  content: (
                    <div className="flex h-full flex-col">
                      <div className="flex items-center gap-2 text-[#22524c] text-[12px] font-semibold"><Wrench className="h-4 w-4" /> Post once</div>
                      <div className="mt-4 flex-1 rounded-2xl bg-[#f3fbfa] border border-[#d8e7e3] p-4">
                        <svg viewBox="0 0 320 170" className="w-full h-auto" aria-hidden="true">
                          <rect x="18" y="16" width="284" height="138" rx="18" fill="#fff"/>
                          <rect x="36" y="36" width="120" height="10" rx="5" fill="#dcefeb"/>
                          <rect x="36" y="54" width="180" height="12" rx="6" fill="#22524c" fillOpacity=".12"/>
                          <rect x="36" y="74" width="150" height="12" rx="6" fill="#22524c" fillOpacity=".08"/>
                          <rect x="36" y="100" width="72" height="28" rx="10" fill="#22524c"/>
                          <text x="52" y="118" fontSize="11" fill="#fff" fontFamily="Inter, sans-serif" fontWeight="700">Post job</text>
                          <circle cx="246" cy="90" r="38" fill="#8ddbd2" fillOpacity=".35"/>
                          <path d="M232 90l10 10 20-24" fill="none" stroke="#22524c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                          <rect x="206" y="38" width="74" height="18" rx="9" fill="#fff1df"/>
                          <text x="220" y="51" fontSize="9" fill="#a24a18" fontFamily="Inter, sans-serif" fontWeight="700">G12 · WEST END</text>
                        </svg>
                      </div>
                      <div className="mt-5">
                        <h3 className="text-[24px] leading-tight font-extrabold tracking-[-0.02em] text-[#1c1e1d]">Post the job once</h3>
                        <p className="mt-2 text-[14px] leading-relaxed text-[#565b58]">Describe what needs doing, add photos and your postcode. Local providers who match can respond.</p>
                      </div>
                    </div>
                  ),
                  colSpan: 2,
                  rowSpan: 2,
                },
                {
                  label: "Verified",
                  title: "Verified local providers",
                  description: "Providers apply and are reviewed before they can send offers, so customers start from a safer place.",
                  icon: <BadgeCheck className="h-4 w-4" />,
                  content: (
                    <div className="flex h-full flex-col justify-between">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-[#22524c] text-[12px] font-semibold"><BadgeCheck className="h-4 w-4" /> Verified</div>
                          <h3 className="mt-4 text-[22px] leading-tight font-extrabold tracking-[-0.02em] text-[#1c1e1d]">Verified local providers</h3>
                          <p className="mt-2 max-w-[320px] text-[14px] leading-relaxed text-[#565b58]">Providers apply and are reviewed before they can send offers, so customers start from a safer place.</p>
                        </div>
                        <svg viewBox="0 0 120 120" className="hidden sm:block h-28 w-28 shrink-0" aria-hidden="true">
                          <circle cx="60" cy="60" r="52" fill="#dcf4f1"/>
                          <circle cx="60" cy="48" r="16" fill="#22524c" fillOpacity=".18"/>
                          <path d="M34 92c4-14 16-22 26-22s22 8 26 22" fill="#22524c" fillOpacity=".18"/>
                          <circle cx="86" cy="78" r="18" fill="#22524c"/>
                          <path d="M79 78l5 5 10-12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    </div>
                  ),
                  colSpan: 2,
                  rowSpan: 1,
                },
                {
                  label: "Clear offers",
                  title: "Compare clear offers",
                  description: "See messages and prices in your dashboard instead of chasing quotes across chats and calls.",
                  icon: <MessageSquare className="h-4 w-4" />,
                  content: (
                    <div className="flex h-full flex-col">
                      <div className="flex items-center gap-2 text-[#22524c] text-[12px] font-semibold"><MessageSquare className="h-4 w-4" /> Clear offers</div>
                      <div className="mt-4 space-y-2 flex-1">
                        {[["A. Khan", "£45"], ["West End Handyman", "£55"]].map(([n,p],i)=>(
                          <div key={n} className={`flex items-center justify-between rounded-xl border px-3 py-2 ${i===0?"border-[#8ddbd2] bg-[#f3fbfa]":"border-[#e7e0d5] bg-white"}`}>
                            <span className="text-[11px] font-semibold text-[#1c1e1d]">{n}</span>
                            <span className="text-[11px] font-extrabold text-[#22524c]">{p}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4">
                        <h3 className="text-[20px] leading-tight font-extrabold tracking-[-0.02em] text-[#1c1e1d]">Compare clear offers</h3>
                        <p className="mt-2 text-[13px] leading-relaxed text-[#565b58]">See messages and prices in your dashboard.</p>
                      </div>
                    </div>
                  ),
                  colSpan: 1,
                  rowSpan: 1,
                },
                {
                  label: "Support",
                  title: "Make a complaint",
                  description: "If something goes wrong, report it from the job page or contact the ROS team directly.",
                  icon: <ShieldCheck className="h-4 w-4" />,
                  content: (
                    <div className="flex h-full flex-col">
                      <div className="flex items-center gap-2 text-[#22524c] text-[12px] font-semibold"><ShieldCheck className="h-4 w-4" /> Support</div>
                      <div className="mt-4 flex flex-1 items-center justify-center rounded-2xl bg-[#fffaf2] border border-[#efe4cf]">
                        <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
                          <path d="M60 18l28 10v24c0 20-12 34-28 42-16-8-28-22-28-42V28l28-10z" fill="#22524c" fillOpacity=".12" stroke="#22524c" strokeWidth="2.5"/>
                          <path d="M50 60l7 7 14-18" fill="none" stroke="#22524c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                      <div className="mt-4">
                        <h3 className="text-[20px] leading-tight font-extrabold tracking-[-0.02em] text-[#1c1e1d]">Make a complaint</h3>
                        <p className="mt-2 text-[13px] leading-relaxed text-[#565b58]">Report an issue from the job page or contact ROS.</p>
                      </div>
                    </div>
                  ),
                  colSpan: 1,
                  rowSpan: 1,
                },
                {
                  label: "After completion",
                  title: "Reviews after completion",
                  description: "After a completed job, both sides can leave feedback. No fake testimonials — real jobs only.",
                  icon: <Star className="h-4 w-4" />,
                  content: (
                    <div className="flex h-full flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-[#22524c] text-[12px] font-semibold"><Star className="h-4 w-4" /> After completion</div>
                        <h3 className="mt-4 text-[24px] leading-tight font-extrabold tracking-[-0.02em] text-[#1c1e1d]">Reviews after completion</h3>
                        <p className="mt-2 max-w-[420px] text-[14px] leading-relaxed text-[#565b58]">After a completed job, both sides can leave feedback. No fake testimonials — real jobs only.</p>
                      </div>
                      <div className="mt-4 rounded-2xl bg-[#f9f5ef] border border-[#e7e0d5] p-4">
                        <div className="flex gap-1 text-[#22524c]">{[1,2,3,4,5].map(i => <Star key={i} className="h-4 w-4 fill-[#f6d46a] text-[#f6d46a]" />)}</div>
                        <p className="mt-2 text-[13px] text-[#565b58]">“Clear, quick and professional.”</p>
                      </div>
                    </div>
                  ),
                  colSpan: 2,
                  rowSpan: 1,
                },
                {
                  label: "Local pilot",
                  title: "Built for the West End",
                  description: "A local pilot by postcode district — focused on nearby help that actually serves Glasgow’s West End.",
                  icon: <MapPin className="h-4 w-4" />,
                  content: (
                    <div className="flex h-full items-end justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-[#22524c] text-[12px] font-semibold"><MapPin className="h-4 w-4" /> Local pilot</div>
                        <h3 className="mt-4 text-[24px] leading-tight font-extrabold tracking-[-0.02em] text-[#1c1e1d]">Built for the West End</h3>
                        <p className="mt-2 max-w-[300px] text-[14px] leading-relaxed text-[#565b58]">A local pilot by postcode district — focused on nearby help that actually serves Glasgow’s West End.</p>
                      </div>
                      <svg viewBox="0 0 140 140" className="hidden sm:block h-28 w-28 shrink-0" aria-hidden="true">
                        <circle cx="70" cy="70" r="54" fill="#dcf4f1"/>
                        <path d="M70 28c-16 0-28 12-28 28 0 21 28 52 28 52s28-31 28-52c0-16-12-28-28-28z" fill="#22524c" fillOpacity=".18" stroke="#22524c" strokeWidth="2.5"/>
                        <circle cx="70" cy="56" r="10" fill="#22524c"/>
                        <text x="52" y="126" fontSize="10" fill="#22524c" fontFamily="Inter, sans-serif" fontWeight="700">G11 G12 G3</text>
                      </svg>
                    </div>
                  ),
                  colSpan: 2,
                  rowSpan: 1,
                },
              ]}
            />
          </div>
        </div>
      </section>

      {/* Trust */}
      <section id="trust" className="border-b border-[#e7e0d5] bg-[#fffcf7] py-16 md:py-24">
        <div className="wrap">
          <div className="grid items-start gap-10 lg:grid-cols-[52%_48%] lg:gap-12">
            <div>
              <span className="pill">Trust</span>
              <h2 className="mt-4 text-[30px] leading-[1.08] sm:text-[38px] lg:text-[44px]">
                You can see what people say before you hire
              </h2>
              <p className="mt-4 max-w-[460px] text-[15.5px] leading-relaxed text-[#565b58] md:text-[16.5px]">
                ROS is built so nobody has to hire blind. Providers are approved
                before they can send offers, every completed job can be rated,
                and anything that goes wrong can be reported.
              </p>

              <div className="mt-8 space-y-4">
                {trustPoints.map((point) => (
                  <div key={point.title} className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#dcf4f1] text-[#22524c]">
                      <point.Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[15px] font-bold text-[#1c1e1d]">{point.title}</p>
                      <p className="mt-1 text-[14.5px] leading-relaxed text-[#565b58]">{point.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <TrustpilotCard
              businessUnitId={trustpilotBusinessUnitId}
              templateId={trustpilotTemplateId}
              profileUrl={trustpilotUrl}
              score={trustpilotScore ?? null}
            />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-b border-[#e7e0d5] bg-[#f9f5ef] py-16 md:py-24">
        <div className="wrap">
          <div className="grid gap-10 lg:grid-cols-[38%_62%] lg:gap-12">
            <div>
              <span className="pill">FAQ</span>
              <h2 className="mt-4 text-[30px] leading-[1.08] sm:text-[38px] lg:text-[44px]">
                Questions people ask before getting started
              </h2>
              <p className="mt-4 max-w-[420px] text-[15.5px] leading-relaxed text-[#565b58]">
                Everything you need to know about posting jobs, getting offers, and using ROS in Glasgow’s West End.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/post-job" className="btn btn-primary">Post a job</Link>
                <Link href="/contact" className="btn btn-link">Contact us</Link>
              </div>
            </div>
            <div>
              <RosFaq faqs={faqs} />
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-[#fffcf7] py-16 md:py-24">
        <div className="wrap">
          <div className="relative overflow-hidden rounded-[32px] border border-[#d8e7e3] bg-[#22524c] px-6 py-12 text-white md:px-12 md:py-16">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#8ddbd2]/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 left-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#cfe9e5] ring-1 ring-white/15">
                  <MapPin className="h-3.5 w-3.5" /> Glasgow’s West End
                </p>
                <h2 className="mt-4 max-w-[720px] text-[32px] leading-[1.04] font-extrabold tracking-[-0.04em] sm:text-[42px] lg:text-[50px]">
                  Need something fixed? <span className="text-[#8ddbd2]">Find local help.</span>
                </h2>
                <p className="mt-4 max-w-[560px] text-[15.5px] leading-relaxed text-white/80 md:text-[17px]">
                  Post your job for free and get offers from verified local providers in Glasgow’s West End. Or apply as a provider and find work nearby.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <Link href="/post-job" className="inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-[14px] font-bold text-[#22524c] hover:bg-[#f4efe6] transition-colors">
                    Post a job
                  </Link>
                  <Link href="/provide/apply" className="inline-flex items-center gap-2 text-[14px] font-semibold text-white underline underline-offset-4 decoration-white/40 hover:decoration-white">
                    Offer your services <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:w-[320px] lg:grid-cols-1">
                <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/10">
                  <p className="text-[11px] font-semibold text-[#cfe9e5]">For customers</p>
                  <p className="mt-1 text-[14px] font-bold">Post a job in minutes</p>
                  <p className="mt-1 text-[12px] text-white/75">Free to post. Compare offers.</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/10">
                  <p className="text-[11px] font-semibold text-[#cfe9e5]">For providers</p>
                  <p className="mt-1 text-[14px] font-bold">Find local work</p>
                  <p className="mt-1 text-[12px] text-white/75">Get approved, send offers.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
