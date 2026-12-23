import "server-only";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "./db";
import { requireUser } from "./auth";
import { isUuid } from "./constants";

/** Load a project for a page, allowing only its owner and its assigned professional. */
export async function loadProjectForPage(id: string, path: string) {
  if (!isUuid(id)) notFound();
  const user = await requireUser(path);
  const project = await db().query.projects.findFirst({ where: eq(schema.projects.id, id) });
  if (!project || (project.ownerId !== user.id && project.proId !== user.id)) notFound();
  return { user, project, isOwner: project.ownerId === user.id };
}

/** Same check for server actions: returns null instead of a 404. */
export async function loadProjectForAction(id: string) {
  const user = await requireUser();
  if (!isUuid(id)) return null;
  const project = await db().query.projects.findFirst({ where: eq(schema.projects.id, id) });
  if (!project || (project.ownerId !== user.id && project.proId !== user.id)) return null;
  return { user, project, isOwner: project.ownerId === user.id };
}
