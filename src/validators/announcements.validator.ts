import { z } from "zod";

export const announcementFields = {
  title: z.string().trim().min(5).max(50),
  description: z.string().trim().min(10),
  price: z.coerce.number().positive(),
  category: z.enum(["sale", "service", "job", "other"]),
};

export const createAnnouncementSchema = z.object(announcementFields).strict();
export const updateAnnouncementSchema = createAnnouncementSchema.partial();

export const idParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const announcementsQuerySchema = z.object({
  search: z.string().optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
  page: z.coerce.number().int().positive().default(1),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
