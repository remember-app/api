import { sql } from "../../integrations/db/index.ts";
import type { Consumable } from "../../types/consumables.ts";
import type { UserId } from "../../types/id.ts";

export type ConsumableRow = {
  balance: string;
  hold: string;
  storage: string;
  storageUsed: string;
};

export const consumableColumns = sql`
  balance,
  hold,
  storage_bytes as "storage",
  storage_used as "storageUsed"
`;

export function toConsumable(row: ConsumableRow): Consumable {
  const balance = Number(row.balance);
  const hold = Number(row.hold);
  const storage = Number(row.storage);
  const used = Number(row.storageUsed);
  return {
    money: { balance, hold, available: balance - hold },
    storage: { total: storage, used, available: storage - used },
  };
}

export async function getConsumables(userId: UserId): Promise<Consumable> {
  const [row] = await sql<ConsumableRow[]>`
    select ${consumableColumns} from users where id = ${userId}
  `;
  if (!row) throw new Error("user not found while reading consumables");
  return toConsumable(row);
}
