import { z } from "zod";
import { emailSchema } from "@/lib/schemas/common";

export const waitlistSchema = z.object({
  email: emailSchema,
  postcode: z.string().trim().min(5, "Enter your postcode.").max(10, "Enter your postcode."),
  service: z
    .string()
    .trim()
    .max(80, "Use 80 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

export const reportSchema = z.object({
  targetType: z.enum(["provider", "job", "community_post"]),
  targetId: z.uuid("Choose something to report."),
  reason: z
    .string()
    .trim()
    .min(10, "Tell us what is wrong in at least 10 characters.")
    .max(500, "Use 500 characters or fewer."),
});
