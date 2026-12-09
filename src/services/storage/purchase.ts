import { sql } from "../../integrations/db/index.ts";
import type { Consumable } from "../../types/consumables.ts";
import type { UserId } from "../../types/id.ts";
import { toConsumable } from "../consumable/queries.ts";
import { storagePrice } from "../settings/settings.ts";

const MIB = 1048576;

export type PurchaseResult =
  | { purchase: { storage: number; cost: number }; consumables: Consumable }
  | { denial: "invalid" | "insufficient" };

export async function purchaseStorage(
  userId: UserId,
  storage: number,
): Promise<PurchaseResult> {
  if (!Number.isSafeInteger(storage) || storage < MIB || storage % MIB !== 0) {
    return { denial: "invalid" };
  }
  const price = await storagePrice();
  const cost = (storage / MIB) * price.perMb;
  if (!Number.isSafeInteger(cost) || cost < 0) return { denial: "invalid" };

  return sql.begin(async (tx) => {
    const [row] = await tx<
      {
        balance: string;
        hold: string;
        storage: string;
        storageUsed: string;
      }[]
    >`
      update users
      set balance = balance - ${cost},
          storage_bytes = storage_bytes + ${storage}
      where id = ${userId} and balance - hold >= ${cost}
      returning
        balance,
        hold,
        storage_bytes as "storage",
        storage_used as "storageUsed"
    `;
    if (!row) return { denial: "insufficient" } as const;
    await tx`
      insert into storage_purchases (user_id, storage, cost, price)
      values (${userId}, ${storage}, ${cost}, ${price.perMb})
    `;
    return {
      purchase: { storage, cost },
      consumables: toConsumable(row),
    };
  });
}
