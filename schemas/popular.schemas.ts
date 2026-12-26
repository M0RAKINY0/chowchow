import { z } from "zod";

export const popularVendorIdSchema = z.string().uuid();

export const popularFoodQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type PopularFoodQuery = z.infer<typeof popularFoodQuerySchema>;
