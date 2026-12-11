"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

type Faq = { q: string; a: string };

function FaqItem({
  q,
  a,
  open,
  onToggle,
}: {
  q: string;
  a: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-b" style={{ borderColor: "var(--color-line)" }}>
      <h3>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-5 py-[18px] text-left"
        >
          <span className="text-[14.5px] leading-snug font-semibold" style={{ color: "var(--color-ink)" }}>{q}</span>
          <span
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors"
            style={{ background: open ? "var(--color-forest)" : "var(--color-mint-soft)", color: open ? "var(--color-surface)" : "var(--color-forest)" }}
            aria-hidden="true"
          >
            {open ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          </span>
        </button>
      </h3>
      <div className="acc-panel" data-open={open}>
        <div>
          <p className="max-w-[540px] pb-5 pr-10 text-[13.5px] leading-relaxed" style={{ color: "var(--color-muted)" }}>{a}</p>
        </div>
      </div>
    </div>
  );
}

export function RosFaq({ faqs }: { faqs: Faq[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const half = Math.ceil(faqs.length / 2);
  const columns = [faqs.slice(0, half), faqs.slice(half)];
  return (
    <div className="grid gap-x-16 md:grid-cols-2">
      {columns.map((column, colIndex) => (
        <div key={colIndex} className="border-t" style={{ borderColor: "var(--color-line)" }}>
          {column.map((faq, rowIndex) => {
            const index = colIndex * half + rowIndex;
            return (
              <FaqItem
                key={faq.q}
                q={faq.q}
                a={faq.a}
                open={open === index}
                onToggle={() => setOpen(open === index ? null : index)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
