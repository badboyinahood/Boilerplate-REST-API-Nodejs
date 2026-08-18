import type { Request, Response } from "express";
import createError from "http-errors";
import prisma from "../../prisma/client.ts";
import type {
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
} from "../validators/announcements.validator.ts";

const authorSelect = {
  id: true,
  username: true,
  email: true,
  name: true,
} as const;
const includeUser = { user: { select: authorSelect } } as const;

export async function listAnnouncements(_req: Request, res: Response) {
  const { search, sort, page } = res.locals.query as {
    search?: string;
    sort: "newest" | "oldest";
    page: number;
  };

  const where = search?.trim()
    ? { title: { contains: search.trim(), mode: "insensitive" as const } }
    : {};
  const perPage = 10;

  const [data, total] = await prisma.$transaction([
    prisma.announcement.findMany({
      where,
      include: includeUser,
      orderBy: { createdAt: sort === "oldest" ? "asc" : "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.announcement.count({ where }),
  ]);

  res.json({
    data,
    pagination: {
      total,
      page,
      totalPages: Math.ceil(total / perPage),
      perPage,
    },
  });
}

export async function getAnnouncement(_req: Request, res: Response) {
  const announcement = await prisma.announcement.findUnique({
    where: { id: res.locals.params.id },
    include: includeUser,
  });

  if (!announcement) throw createError(404, "Announcement not found");

  res.json(announcement);
}

export async function createAnnouncement(
  req: Request<{}, {}, CreateAnnouncementInput>,
  res: Response,
) {
  const announcement = await prisma.announcement.create({
    data: { ...req.body, userId: Number(req.user!.sub) },
    include: includeUser,
  });
  res.status(201).json(announcement);
}

async function ownedAnnouncement(id: number, userId: number) {
  const announcement = await prisma.announcement.findUnique({ where: { id } });

  if (!announcement) throw createError(404, "Announcement not found");
  if (announcement.userId !== userId) throw createError(403, "Access denied");

  return announcement;
}

export async function updateAnnouncement(
  req: Request<{}, {}, UpdateAnnouncementInput>,
  res: Response,
) {
  const id = res.locals.params.id as number;

  await ownedAnnouncement(id, Number(req.user!.sub));

  const announcement = await prisma.announcement.update({
    where: { id },
    data: req.body,
    include: includeUser,
  });

  res.json(announcement);
}

export async function deleteAnnouncement(req: Request, res: Response) {
  const id = res.locals.params.id as number;

  await ownedAnnouncement(id, Number(req.user!.sub));
  await prisma.announcement.delete({ where: { id } });

  res.status(204).end();
}
