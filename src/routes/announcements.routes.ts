import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncement,
  listAnnouncements,
  updateAnnouncement,
} from "../controllers/announcements.controller.ts";
import { authenticate } from "../middleware/authenticate.ts";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.ts";
import {
  announcementsQuerySchema,
  createAnnouncementSchema,
  idParamsSchema,
  updateAnnouncementSchema,
} from "../validators/announcements.validator.ts";
import { registry } from "../openapi.ts";
import { z } from "zod";
import { upload } from "../middleware/upload.ts";

const router = Router();
const createAnnouncementFormSchema = createAnnouncementSchema.extend({
  image: z.string().openapi({ format: "binary" }).optional(),
});
const updateAnnouncementFormSchema = updateAnnouncementSchema.extend({
  image: z.string().openapi({ format: "binary" }).optional(),
});

function requireUpdatePayload(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (Object.keys(req.body).length === 0 && !req.file) {
    return res.status(400).json({
      error: "Validation failed",
      details: {
        formErrors: ["At least one field or an image is required"],
        fieldErrors: {},
      },
    });
  }

  next();
}

router.get("/", validateQuery(announcementsQuerySchema), listAnnouncements);
router.get("/:id", validateParams(idParamsSchema), getAnnouncement);
router.post(
  "/",
  authenticate,
  upload.single("image"),
  validateBody(createAnnouncementSchema),
  createAnnouncement,
);
router.patch(
  "/:id",
  authenticate,
  validateParams(idParamsSchema),
  upload.single("image"),
  validateBody(updateAnnouncementSchema),
  requireUpdatePayload,
  updateAnnouncement,
);
router.delete(
  "/:id",
  authenticate,
  validateParams(idParamsSchema),
  deleteAnnouncement,
);

const unauthorized = { description: "Unauthorized" };

registry.registerPath({
  method: "get",
  path: "/announcements",
  summary: "List announcements",
  request: { query: announcementsQuerySchema },
  responses: {
    200: { description: "Paginated announcements" },
    400: { description: "Invalid query" },
  },
});

registry.registerPath({
  method: "get",
  path: "/announcements/{id}",
  summary: "Get an announcement",
  request: { params: idParamsSchema },
  responses: {
    200: { description: "Announcement" },
    404: { description: "Not found" },
  },
});

registry.registerPath({
  method: "post",
  path: "/announcements",
  summary: "Create an announcement",
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        "multipart/form-data": { schema: createAnnouncementFormSchema },
      },
    },
  },
  responses: {
    201: { description: "Created" },
    401: unauthorized,
  },
});

registry.registerPath({
  method: "patch",
  path: "/announcements/{id}",
  summary: "Update own announcement",
  security: [{ bearerAuth: [] }],
  request: {
    params: idParamsSchema,
    body: {
      content: {
        "multipart/form-data": { schema: updateAnnouncementFormSchema },
      },
    },
  },
  responses: {
    200: { description: "Updated" },
    401: unauthorized,
    403: { description: "Access denied" },
    404: { description: "Not found" },
  },
});

registry.registerPath({
  method: "delete",
  path: "/announcements/{id}",
  summary: "Delete own announcement",
  security: [{ bearerAuth: [] }],
  request: { params: idParamsSchema },
  responses: {
    204: { description: "Deleted" },
    401: unauthorized,
    403: { description: "Access denied" },
    404: { description: "Not found" },
  },
});

export default router;
