import { z } from "zod";
import { CONTACT_DETAILS_MESSAGE, containsContactDetails } from "@/lib/contact-guard";

export const reviewSchema = z.object({
  jobId: z.string().uuid(),
  rating: z.coerce.number().int().min(1, "Select a rating.").max(5, "Select a rating."),
  comment: z
    .string()
    .trim()
    .min(5, "Please write a short review (at least 5 characters).")
    .max(1200, "Please keep your review under 1200 characters.")
    .refine((value) => !containsContactDetails(value), CONTACT_DETAILS_MESSAGE),
});
