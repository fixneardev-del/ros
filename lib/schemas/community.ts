import { z } from "zod";

export const communityKinds = ["question", "tip", "experience"] as const;

export type CommunityKind = (typeof communityKinds)[number];

export const communityKindLabels: Record<CommunityKind, string> = {
  question: "Question",
  tip: "Tip",
  experience: "Experience",
};

export const communityPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Give your post a title of at least 5 characters.")
    .max(140, "Keep the title under 140 characters."),
  body: z
    .string()
    .trim()
    .min(10, "Write a little more so people can help.")
    .max(4000, "Keep the post under 4000 characters."),
  kind: z.enum(communityKinds),
  postcodeDistrict: z
    .string()
    .trim()
    .max(4, "Use a short postcode district, for example G12.")
    .optional()
    .or(z.literal("")),
});
