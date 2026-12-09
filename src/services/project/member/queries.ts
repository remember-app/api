import { type Db, sql } from "../../../integrations/db/index.ts";
import { page } from "../../../pagination.ts";
import type { Page } from "../../../types/api.ts";
import type { ProjectId, UserId } from "../../../types/id.ts";
import type { ProjectMember } from "../../../types/project.ts";
import { avatarUrls } from "../../avatar/queries.ts";

const memberColumns = sql`
  pm.user_id as "userId",
  u.username,
  u.name,
  pm.role,
  pm.contribution,
  coalesce(mc.money, 0)::text as "money",
  coalesce(mc.storage, 0)::text as "storage",
  pm.joined_at as "joinedAt",
  pm.invited_by as "invitedBy"
`;

type MemberRow = Omit<ProjectMember, "contributions" | "avatarUrl"> & {
  money: string;
  storage: string;
};

export function toMember(row: MemberRow, avatarUrl: string | null): ProjectMember {
  const { money, storage, ...member } = row;
  return {
    ...member,
    avatarUrl,
    contributions: { money: Number(money), storage: Number(storage) },
  };
}

export async function memberOf(
  projectId: ProjectId,
  userId: UserId,
  db: Db = sql,
): Promise<ProjectMember | undefined> {
  const [row] = await db<MemberRow[]>`
    select ${memberColumns}
    from project_members pm
    join users u on u.id = pm.user_id
    left join memory_contributions mc
      on mc.project_id = pm.project_id and mc.user_id = pm.user_id
    where pm.project_id = ${projectId} and pm.user_id = ${userId}
  `;
  if (!row) return undefined;
  const avatars = await avatarUrls([row.userId]);
  return toMember(row, avatars.get(row.userId) ?? null);
}

export async function allMembers(projectId: ProjectId): Promise<ProjectMember[]> {
  const rows = await sql<MemberRow[]>`
    select ${memberColumns}
    from project_members pm
    join users u on u.id = pm.user_id
    left join memory_contributions mc
      on mc.project_id = pm.project_id and mc.user_id = pm.user_id
    where pm.project_id = ${projectId}
    order by pm.joined_at, pm.user_id
  `;
  const avatars = await avatarUrls(rows.map((row) => row.userId));
  return rows.map((row) => toMember(row, avatars.get(row.userId) ?? null));
}

export async function listMembers(
  projectId: ProjectId,
  limit: number,
  offset: number,
): Promise<Page<ProjectMember>> {
  const rows = await sql<MemberRow[]>`
    select ${memberColumns}
    from project_members pm
    join users u on u.id = pm.user_id
    left join memory_contributions mc
      on mc.project_id = pm.project_id and mc.user_id = pm.user_id
    where pm.project_id = ${projectId}
    order by pm.joined_at, pm.user_id
    limit ${limit + 1} offset ${offset}
  `;
  const avatars = await avatarUrls(rows.map((row) => row.userId));
  return page(
    rows.map((row) => toMember(row, avatars.get(row.userId) ?? null)),
    limit,
    offset,
  );
}
