import { Suspense } from "react";
import type { Metadata } from "next";
import { Mail, MessageSquare, Reply } from "lucide-react";
import { requireAdmin } from "@/lib/permissions";
import { getContactMessages } from "@/lib/data/contact-messages";
import { getSupportEmail } from "@/lib/data/settings";
import { replyToContactMessage } from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Admin support inbox" };

async function MessagesContent() {
  await requireAdmin();
  const [messages, supportEmail] = await Promise.all([
    getContactMessages(),
    getSupportEmail(),
  ]);

  const unread = messages.filter((message) => message.status === "new");

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Admin</p>
          <h1 className="mt-2">Support inbox</h1>
          <p className="mt-2 max-w-[70ch] text-muted">
            Every message sent through the public contact form arrives here.
            You can read it and answer it without leaving the dashboard.
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-control border border-line bg-slate-100 p-4 text-sm">
        <p className="flex items-start gap-2">
          <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="font-bold text-foreground">
              Where enquiries are sent:{" "}
            </span>
            {supportEmail ? (
              <a
                href={`mailto:${supportEmail}`}
                className="font-bold text-primary underline underline-offset-4"
              >
                {supportEmail}
              </a>
            ) : (
              <span className="text-danger-fg">
                No support address is set. Add one on the settings page or in
                the environment, otherwise enquiries are not delivered by email.
              </span>
            )}
            . Change this on{" "}
            <a
              href="/admin/settings"
              className="font-bold text-primary underline underline-offset-4"
            >
              the settings page
            </a>
            .
          </span>
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-surface border border-line bg-surface p-5">
          <p className="text-sm font-bold text-muted">Waiting for a reply</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {unread.length}
          </p>
        </div>
        <div className="rounded-surface border border-line bg-surface p-5">
          <p className="text-sm font-bold text-muted">Answered</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {messages.filter((message) => message.status === "replied").length}
          </p>
        </div>
        <div className="rounded-surface border border-line bg-surface p-5">
          <p className="text-sm font-bold text-muted">Total received</p>
          <p className="mt-2 text-3xl font-bold text-foreground">
            {messages.length}
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {messages.length > 0 ? (
          messages.map((message) => (
            <article
              key={message.id}
              className="rounded-surface border border-line bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold">{message.subject}</h2>
                    {message.source === "email" ? (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-foreground">
                        Received by email
                      </span>
                    ) : null}
                    {message.status === "new" ? (
                      <span className="rounded-full bg-warning-bg px-3 py-1 text-xs font-bold text-warning-fg">
                        Waiting for a reply
                      </span>
                    ) : (
                      <span className="rounded-full bg-success-bg px-3 py-1 text-xs font-bold text-success-fg">
                        Answered
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    From{" "}
                    <a
                      href={`mailto:${message.email}`}
                      className="font-bold text-primary underline underline-offset-4"
                    >
                      {message.name} ({message.email})
                    </a>
                    {message.toEmail ? <> · To <span className="font-medium text-foreground">{message.toEmail}</span></> : null}
                    {" "}· {formatDate(message.createdAt)}
                  </p>
                </div>
              </div>

              <p className="mt-4 whitespace-pre-line text-sm leading-6">
                {message.message}
              </p>

              {message.reply ? (
                <div className="mt-4 rounded-control border border-line bg-slate-100 p-4">
                  <p className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <Reply className="size-4 text-primary" aria-hidden />
                    Your reply
                    {message.repliedByName ? ` — ${message.repliedByName}` : ""}
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6">
                    {message.reply}
                  </p>
                </div>
              ) : null}

              {message.status === "new" ? (
                <details className="mt-4 rounded-control border border-line p-4">
                  <summary className="cursor-pointer text-sm font-bold text-primary">
                    <span className="inline-flex items-center gap-2">
                      <MessageSquare className="size-4" aria-hidden />
                      Write a reply
                    </span>
                  </summary>
                  <form action={replyToContactMessage} className="mt-4 space-y-3">
                    <input type="hidden" name="id" value={message.id} />
                    <label
                      htmlFor={`reply-${message.id}`}
                      className="block text-sm font-bold"
                    >
                      Your reply to {message.name}
                    </label>
                    <textarea
                      id={`reply-${message.id}`}
                      name="reply"
                      rows={5}
                      required
                      minLength={5}
                      maxLength={4000}
                      placeholder="Type your answer here. It is emailed to the sender and kept on the message."
                      className="block w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" className="min-h-10 px-4 text-sm">
                        Send reply
                      </Button>
                    </div>
                  </form>
                </details>
              ) : null}

              {message.status === "new" ? (
                <form action={replyToContactMessage} className="mt-3">
                  <input type="hidden" name="id" value={message.id} />
                  <input type="hidden" name="close" value="1" />
                  <Button
                    type="submit"
                    variant="quiet"
                    className="min-h-10 px-3 text-sm"
                  >
                    Close without replying
                  </Button>
                </form>
              ) : null}
            </article>
          ))
        ) : (
          <div className="rounded-surface border border-line bg-surface p-5">
            <p className="font-bold">No messages yet</p>
            <p className="mt-1 text-sm text-muted">
              Enquiries sent through the public contact page appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-64 rounded bg-slate-100" />
          <div className="h-64 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
