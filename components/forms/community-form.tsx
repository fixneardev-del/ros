"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createCommunityPost } from "@/lib/actions/community";
import {
  communityKinds,
  communityKindLabels,
  type CommunityKind,
} from "@/lib/schemas/community";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/mend/form-message";
import { SubmitButton } from "@/components/mend/submit-button";

export function CommunityPostForm() {
  const router = useRouter();
  const [state, action] = useActionState(createCommunityPost, null);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage
        error={state && !state.ok ? state.error.message : null}
        fields={state && !state.ok ? state.error.fields : undefined}
        success={state?.ok ? "Your post is live in the community." : null}
      />

      <Field label="What kind of post is this?" htmlFor="kind">
        <Select id="kind" name="kind" defaultValue={communityKinds[0]}>
          {communityKinds.map((kind: CommunityKind) => (
            <option key={kind} value={kind}>
              {communityKindLabels[kind]}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Title"
        htmlFor="title"
        hint="A short summary, for example “Is it worth repairing a boiler?”"
      >
        <Input
          id="title"
          name="title"
          minLength={5}
          maxLength={140}
          required
          placeholder="What do you want to ask or share?"
        />
      </Field>

      <Field
        label="Your post"
        htmlFor="body"
        hint="Add the details someone would need to help you. Please do not post personal details like phone numbers or addresses."
      >
        <Textarea
          id="body"
          name="body"
          minLength={10}
          maxLength={4000}
          required
          placeholder="Tell the community what happened, or what you would like advice on."
        />
      </Field>

      <Field
        label="Postcode district (optional)"
        htmlFor="postcodeDistrict"
        hint="For example G12. This helps people nearby answer."
      >
        <Input
          id="postcodeDistrict"
          name="postcodeDistrict"
          maxLength={4}
          placeholder="G12"
          className="uppercase"
        />
      </Field>

      <SubmitButton label="Post to the community" pendingLabel="Posting…" />
    </form>
  );
}
