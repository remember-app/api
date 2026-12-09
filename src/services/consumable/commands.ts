import { type Db, sql } from "../../integrations/db/index.ts";
import type { Consumable } from "../../types/consumables.ts";
import type { ProjectId, UserId } from "../../types/id.ts";
import { type ConsumableRow, consumableColumns, toConsumable } from "./queries.ts";

export type Grant = {
  money?: number;
  storage?: number;
};

export type Donation = {
  money?: number;
  storage?: number;
};

export type Contribution = {
  money: number;
  storage: number;
};

export type DonationResult =
  | { ok: true; project: Consumable; contribution: Contribution }
  | { denial: "not_found" | "invalid" | "insufficient" };

const assertNonNegative = (value: number | undefined, name: string) => {
  if (value !== undefined && (!Number.isSafeInteger(value) || value < 0)) {
    throw new Error(`${name} must be a non-negative integer`);
  }
};

export async function grant(userId: UserId, grant: Grant): Promise<Consumable> {
  assertNonNegative(grant.money, "money");
  assertNonNegative(grant.storage, "storage");
  const [row] = await sql<ConsumableRow[]>`
    update users
    set balance = users.balance + ${grant.money ?? 0},
        storage_bytes = users.storage_bytes + ${grant.storage ?? 0}
    where id = ${userId}
    returning ${consumableColumns}
  `;
  if (!row) throw new Error("user not found while granting consumables");
  return toConsumable(row);
}

export class StorageFullError extends Error {
  constructor() {
    super("storage is exhausted");
    this.name = "StorageFullError";
  }
}

export async function spendProjectStorage(
  db: Db,
  projectId: ProjectId,
  bytes: number,
): Promise<boolean> {
  if (!Number.isSafeInteger(bytes) || bytes <= 0) return true;
  const [row] = await db<{ ok: boolean }[]>`
    update projects
    set storage_used = storage_used + ${bytes}
    where id = ${projectId} and storage_bytes - storage_used >= ${bytes}
    returning true as ok
  `;
  return Boolean(row);
}

export async function spendUserStorage(db: Db, userId: UserId, bytes: number): Promise<boolean> {
  if (!Number.isSafeInteger(bytes) || bytes <= 0) return true;
  const [row] = await db<{ ok: boolean }[]>`
    update users
    set storage_used = storage_used + ${bytes}
    where id = ${userId} and storage_bytes - storage_used >= ${bytes}
    returning true as ok
  `;
  return Boolean(row);
}

export async function adjustProjectStorage(
  db: Db,
  projectId: ProjectId,
  delta: number,
): Promise<void> {
  if (!Number.isSafeInteger(delta) || delta === 0) return;
  await db`
    update projects
    set storage_used = greatest(0, storage_used + ${delta})
    where id = ${projectId}
  `;
}

export async function adjustUserStorage(db: Db, userId: UserId, delta: number): Promise<void> {
  if (!Number.isSafeInteger(delta) || delta === 0) return;
  await db`
    update users
    set storage_used = greatest(0, storage_used + ${delta})
    where id = ${userId}
  `;
}

export async function donateToProject(
  projectId: ProjectId,
  userId: UserId,
  donation: Donation,
): Promise<DonationResult> {
  const money = donation.money ?? 0;
  const storage = donation.storage ?? 0;
  if (!Number.isSafeInteger(money) || !Number.isSafeInteger(storage)) {
    return { denial: "invalid" };
  }
  if (money < 0 || storage < 0) return { denial: "invalid" };
  if (money === 0 && storage === 0) return { denial: "invalid" };

  return sql.begin(async (tx) => {
    const [member] = await tx<{ role: string }[]>`
      select role from project_members
      where project_id = ${projectId} and user_id = ${userId}
      for update
    `;
    if (!member) return { denial: "not_found" } as const;

    const [user] = await tx<ConsumableRow[]>`
      select ${consumableColumns} from users where id = ${userId} for update
    `;
    if (!user) return { denial: "not_found" } as const;
    const available = toConsumable(user);
    if (available.money.available < money) return { denial: "insufficient" } as const;
    if (available.storage.available < storage) return { denial: "insufficient" } as const;

    const [project] = await tx<ConsumableRow[]>`
      update projects
      set balance = projects.balance + ${money},
          storage_bytes = projects.storage_bytes + ${storage}
      where id = ${projectId}
      returning balance, hold,
        storage_bytes as "storage", storage_used as "storageUsed"
    `;
    if (!project) throw new Error("project donation returned no row");

    await tx`
      update users
      set balance = users.balance - ${money},
          storage_used = users.storage_used + ${storage}
      where id = ${userId}
    `;
    const [contribution] = await tx<{ money: string; storage: string }[]>`
      insert into memory_contributions (project_id, user_id, money, storage)
      values (${projectId}, ${userId}, ${money}, ${storage})
      on conflict (project_id, user_id) do update
      set money = memory_contributions.money + excluded.money,
          storage = memory_contributions.storage + excluded.storage,
          updated_at = now()
      returning money, storage
    `;
    if (!contribution) throw new Error("contribution upsert returned no row");

    return {
      ok: true,
      project: toConsumable(project),
      contribution: {
        money: Number(contribution.money),
        storage: Number(contribution.storage),
      },
    };
  });
}
