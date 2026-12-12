import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "replied" | "closed";
  source: "form" | "email";
  toEmail: string | null;
  fromName: string | null;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
  repliedByName: string | null;
}

/**
 * Stores a message from the public contact form.
 *
 * The insert uses the caller's own session. The row level security policy
 * only allows an administrator to read it back, so a message is written once
 * and then belongs to the admin.
 */
export async function storeContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const supabase = await createServerSupabase();
  const { error } = await supabase.from("contact_messages").insert({
    name: input.name,
    email: input.email,
    subject: input.subject,
    message: input.message,
    status: "new",
  });

  return !error;
}

/**
 * The support inbox. An admin reads the enquiries here and answers them from
 * the same screen, so a message never depends on email delivery working.
 */
export async function getContactMessages(): Promise<ContactMessage[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("contact_messages")
    .select(
      "id, name, email, subject, message, status, source, to_email, from_name, reply, replied_at, created_at, replier:profiles!contact_messages_replied_by_fkey(full_name)",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return [];

  return ((data ?? []) as unknown as Array<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
    source: string | null;
    to_email: string | null;
    from_name: string | null;
    reply: string | null;
    replied_at: string | null;
    created_at: string;
    replier: { full_name: string | null } | null;
  }>).map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    status: row.status as ContactMessage["status"],
    source: (row.source === "email" ? "email" : "form") as ContactMessage["source"],
    toEmail: row.to_email,
    fromName: row.from_name,
    reply: row.reply,
    repliedAt: row.replied_at,
    createdAt: row.created_at,
    repliedByName: row.replier?.full_name ?? null,
  }));
}
