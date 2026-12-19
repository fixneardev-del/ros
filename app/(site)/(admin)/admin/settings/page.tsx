import { Suspense } from "react";
import type { Metadata } from "next";
import { Eye, Info } from "lucide-react";
import { requireAdmin } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/data/settings";
import { isPlaceholderDomain } from "@/lib/emails/config";
import { SETTING_DEFINITIONS, SETTINGS_SECTIONS } from "@/lib/settings/definitions";
import { updateSiteSetting } from "@/lib/actions/admin";
import { DashAlert } from "@/components/dash/dash-alert";
import { ErrorState } from "@/components/dash/data-state";

export const metadata: Metadata = { title: "Admin settings" };

type SearchParams = Promise<{ ok?: string; error?: string }>;

async function SettingsContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  await requireAdmin();
  const settingsResult = await getSiteSettings();
  const settings = settingsResult.data;

  return (
    <div>
      <div>
        <p className="dash-kicker">Admin</p>
        <h1 className="mt-2">Public copy and settings</h1>
        <p className="mt-2 max-w-[70ch] text-muted">
          The wording and rules the public site runs on. Each one says what it
          controls and where a customer sees it, so there is never a guess
          about what a setting does.
        </p>
      </div>

      {params.ok ? <DashAlert tone="success">{params.ok}</DashAlert> : null}
      {params.error ? <DashAlert tone="danger">{params.error}</DashAlert> : null}

      {SETTING_DEFINITIONS.length === 0 ? (
        <p className="mt-8 text-muted">No settings have been defined yet.</p>
      ) : null}

      {/*
        The form is only offered when the settings could be read. A read that
        failed leaves every field showing its default, and saving that form
        would replace the admin's own copy with the defaults.
      */}
      {settingsResult.error ? (
        <div className="mt-8">
          <ErrorState
            title="The settings could not be loaded"
            description="Your public copy and settings could not be read, so the form is not shown. Saving it now could replace your copy with the defaults. Please try again."
            retryHref="/admin/settings"
          />
        </div>
      ) : (
        <>
      {SETTINGS_SECTIONS.map((section) => (
        <section key={section.title} className="mt-8">
          <h2>{section.title}</h2>
          <p className="mt-1 text-sm text-muted">{section.description}</p>

          <div className="mt-4 space-y-4">
            {section.keys.map((key) => {
              const definition = SETTING_DEFINITIONS.find(
                (setting) => setting.key === key,
              );
              if (!definition) return null;

              const value = settings[key] ?? definition.fallback;
              const needsRealMailbox =
                key === "support_email" &&
                (!value.trim() || isPlaceholderDomain(value));

              return (
                <div
                  key={key}
                  className="rounded-surface border border-line bg-surface p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold">{definition.label}</h3>
                      <p className="mt-1 max-w-[70ch] text-sm text-muted">
                        {definition.controls}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 flex items-start gap-2 rounded-control border border-line bg-slate-100 p-3 text-sm">
                    <Eye className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span>
                      <span className="font-bold text-foreground">
                        Where it appears:{" "}
                      </span>
                      {definition.appearsOn}
                    </span>
                  </p>

                  {needsRealMailbox ? (
                    <DashAlert tone="danger">
                      Set a real support mailbox you monitor. Until you do, no
                      address is shown to the public and the environment
                      fallback is used if one is configured.
                    </DashAlert>
                  ) : null}

                  <form action={updateSiteSetting} className="mt-4 space-y-3">
                    <input type="hidden" name="key" value={definition.key} />

                    <label
                      htmlFor={`setting-${definition.key}`}
                      className="block text-sm font-bold"
                    >
                      {definition.label}
                    </label>

                    {definition.type === "textarea" ? (
                      <textarea
                        id={`setting-${definition.key}`}
                        name="value"
                        defaultValue={value}
                        rows={3}
                        className="block w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    ) : definition.type === "choice" ? (
                      <select
                        id={`setting-${definition.key}`}
                        name="value"
                        defaultValue={value}
                        className="block w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        {definition.choices?.map((choice) => (
                          <option key={choice.value} value={choice.value}>
                            {choice.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`setting-${definition.key}`}
                        name="value"
                        defaultValue={value}
                        placeholder={definition.placeholder}
                        className="block w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        className="inline-flex min-h-10 items-center rounded-control bg-primary px-4 text-sm font-bold text-primary-fg hover:bg-primary-hover"
                      >
                        Save {definition.label.toLowerCase()}
                      </button>
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                        <Info className="size-3.5" aria-hidden />
                        Internal key:{" "}
                        <code className="rounded bg-slate-100 px-1.5 py-0.5">
                          {definition.key}
                        </code>
                      </span>
                    </div>
                  </form>
                </div>
              );
            })}
          </div>
        </section>
      ))}
        </>
      )}

      <section className="mt-10 rounded-surface border border-line bg-surface p-5">
        <h2 className="font-bold">Pilot area rules</h2>
        <p className="mt-1 text-sm text-muted">
          The postcode districts ROS currently serves. Each one can be turned
          off without removing the jobs already posted in it.
        </p>
        <a
          href="/admin/pilot-area"
          className="mt-3 inline-block font-bold text-primary underline underline-offset-4"
        >
          Manage the pilot area
        </a>
      </section>
    </div>
  );
}

export default function AdminSettingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-64 rounded bg-slate-100" />
          <div className="h-64 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <SettingsContent searchParams={searchParams} />
    </Suspense>
  );
}
