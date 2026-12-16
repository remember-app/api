import type { Db } from "../../integrations/db/index.ts";
import type { ProjectId, UserId } from "../../types/id.ts";
import { releaseQuotedForProject } from "../charges/charges.ts";

type Contribution = {
  userId: UserId;
  money: number;
  storage: number;
};

async function contributions(db: Db, projectId: ProjectId): Promise<Contribution[]> {
  const rows = await db<{ userId: UserId; money: string; storage: string }[]>`
    select user_id as "userId", money::text, storage::text
    from memory_contributions
    where project_id = ${projectId}
    order by user_id
    for update
  `;
  return rows.map((row) => ({
    userId: row.userId,
    money: Number(row.money),
    storage: Number(row.storage),
  }));
}

function shares(total: number, weights: number[]): number[] {
  const sum = weights.reduce((one, two) => one + two, 0);
  if (sum <= 0 || total <= 0) return weights.map(() => 0);
  const parts = weights.map((weight) => Math.floor((total * weight) / sum));
  const remainder = total - parts.reduce((one, two) => one + two, 0);
  if (remainder > 0) {
    const largest = weights.indexOf(Math.max(...weights));
    if (largest >= 0) parts[largest] = (parts[largest] ?? 0) + remainder;
  }
  return parts;
}

export type Release = {
  money?: boolean;
  storage?: boolean;
};

export type Released = {
  money: number;
  storage: number;
};

async function record(
  db: Db,
  projectId: ProjectId,
  kind: "money" | "storage",
  amount: number,
  byUser: UserId,
  rows: Contribution[],
  parts: number[],
): Promise<void> {
  if (amount <= 0) return;
  const [release] = await db<{ id: string }[]>`
    insert into memory_releases (project_id, kind, amount, created_by)
    values (${projectId}, ${kind}, ${amount}, ${byUser})
    returning id
  `;
  if (!release) throw new Error("memory release insert returned no row");
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const share = parts[index];
    if (!row || share === undefined || share <= 0) continue;
    await db`
      insert into memory_release_shares (release_id, user_id, amount)
      values (${release.id}, ${row.userId}, ${share})
      on conflict (release_id, user_id) do nothing
    `;
  }
}

export async function refundProject(db: Db, projectId: ProjectId): Promise<Released> {
  await releaseQuotedForProject(db, projectId);
  const [project] = await db<{ balance: string; storage: string }[]>`
    select balance::text, storage_bytes::text as storage
    from projects where id = ${projectId} for update
  `;
  if (!project) return { money: 0, storage: 0 };
  const rows = await contributions(db, projectId);
  const money = Number(project.balance);
  const storage = Number(project.storage);
  if (money > 0) {
    const parts = shares(
      money,
      rows.map((row) => row.money),
    );
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const share = parts[index];
      if (!row || share === undefined || share <= 0) continue;
      await db`update users set balance = balance + ${share} where id = ${row.userId}`;
    }
  }
  if (storage > 0) {
    const parts = shares(
      storage,
      rows.map((row) => row.storage),
    );
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const share = parts[index];
      if (!row || share === undefined || share <= 0) continue;
      await db`
        update users
        set storage_used = greatest(0, storage_used - ${share})
        where id = ${row.userId}
      `;
    }
  }
  return { money, storage };
}

export async function releaseProject(
  db: Db,
  projectId: ProjectId,
  byUser: UserId,
  release: Release,
): Promise<Released> {
  const [project] = await db<{ balance: string; storage: string; storageUsed: string }[]>`
    select balance::text, storage_bytes::text as storage, storage_used::text as "storageUsed"
    from projects where id = ${projectId} for update
  `;
  if (!project) return { money: 0, storage: 0 };
  const rows = await contributions(db, projectId);
  const money = release.money ? Number(project.balance) : 0;
  const storage = release.storage
    ? Math.max(0, Number(project.storage) - Number(project.storageUsed))
    : 0;

  if (money > 0) {
    const parts = shares(
      money,
      rows.map((row) => row.money),
    );
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const share = parts[index];
      if (!row || share === undefined || share <= 0) continue;
      await db`
        update users set balance = balance + ${share} where id = ${row.userId}
      `;
      await db`
        update memory_contributions
        set money = greatest(0, money - ${share}), updated_at = now()
        where project_id = ${projectId} and user_id = ${row.userId}
      `;
    }
    await db`update projects set balance = balance - ${money} where id = ${projectId}`;
    await record(db, projectId, "money", money, byUser, rows, parts);
  }

  if (storage > 0) {
    const parts = shares(
      storage,
      rows.map((row) => row.storage),
    );
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const share = parts[index];
      if (!row || share === undefined || share <= 0) continue;
      await db`
        update users
        set storage_used = greatest(0, storage_used - ${share})
        where id = ${row.userId}
      `;
      await db`
        update memory_contributions
        set storage = greatest(0, storage - ${share}), updated_at = now()
        where project_id = ${projectId} and user_id = ${row.userId}
      `;
    }
    await db`
      update projects set storage_bytes = storage_bytes - ${storage} where id = ${projectId}
    `;
    await record(db, projectId, "storage", storage, byUser, rows, parts);
  }

  return { money, storage };
}
