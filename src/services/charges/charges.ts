import { type Db, sql } from "../../integrations/db/index.ts";
import type { MontageId, ProjectId, UserId } from "../../types/id.ts";

export type ChargeKind = "montage" | "analysis" | "generation";

export type ChargeView = {
  estimate: number;
  maximum: number;
  actual: number | null;
  status: "quoted" | "charged" | "cancelled";
};

export type NewCharge = {
  jobId: number;
  jobs: number[];
  projectId: ProjectId | null;
  userId: UserId;
  kind: ChargeKind;
  payFrom: "project" | "user";
  estimate: number;
  maximum: number;
  markup: number;
};

const view = (row: {
  estimate: string;
  maximum: string;
  actual: string | null;
  status: ChargeView["status"];
}): ChargeView => ({
  estimate: Number(row.estimate),
  maximum: Number(row.maximum),
  actual: row.actual === null ? null : Number(row.actual),
  status: row.status,
});

export async function createCharge(db: Db, input: NewCharge): Promise<string> {
  const [row] = await db<{ id: string }[]>`
    insert into charges (job_id, project_id, user_id, kind, pay_from, estimate, maximum, markup)
    values (
      ${input.jobId},
      ${input.projectId},
      ${input.userId},
      ${input.kind},
      ${input.payFrom},
      ${input.estimate},
      ${input.maximum},
      ${input.markup}
    )
    returning id
  `;
  if (!row) throw new Error("charge insert returned no row");
  for (const jobId of new Set(input.jobs)) {
    await db`
      insert into charge_jobs (charge_id, job_id)
      values (${row.id}, ${jobId})
      on conflict do nothing
    `;
  }
  return row.id;
}

export async function holdFunds(
  db: Db,
  input: { payFrom: "project" | "user"; projectId: ProjectId | null; userId: UserId },
  amount: number,
): Promise<boolean> {
  if (!Number.isSafeInteger(amount) || amount <= 0) return true;
  if (input.payFrom === "project") {
    if (input.projectId === null) return false;
    const [row] = await db<{ ok: boolean }[]>`
      update projects
      set hold = hold + ${amount}
      where id = ${input.projectId} and balance - hold >= ${amount}
      returning true as ok
    `;
    return Boolean(row);
  }
  const [row] = await db<{ ok: boolean }[]>`
    update users
    set hold = hold + ${amount}
    where id = ${input.userId} and balance - hold >= ${amount}
    returning true as ok
  `;
  return Boolean(row);
}

async function releaseHold(
  db: Db,
  input: { payFrom: "project" | "user"; projectId: string | null; userId: string },
  amount: number,
): Promise<void> {
  if (amount <= 0) return;
  if (input.payFrom === "project" && input.projectId !== null) {
    await db`
      update projects set hold = greatest(0, hold - ${amount}) where id = ${input.projectId}
    `;
    return;
  }
  await db`
    update users set hold = greatest(0, hold - ${amount}) where id = ${input.userId}
  `;
}

export async function releaseQuotedForProject(db: Db, projectId: ProjectId): Promise<void> {
  const rows = await db<
    { payFrom: "project" | "user"; projectId: string | null; userId: string; maximum: string }[]
  >`
    select
      pay_from as "payFrom",
      project_id as "projectId",
      user_id as "userId",
      maximum
    from charges
    where project_id = ${projectId} and status = 'quoted'
    for update
  `;
  for (const row of rows) {
    await releaseHold(db, row, Number(row.maximum));
  }
  await db`
    update charges
    set status = 'cancelled'
    where project_id = ${projectId} and status = 'quoted'
  `;
}

export async function chargeOfMontage(montageId: MontageId): Promise<ChargeView | undefined> {
  const [row] = await sql<
    {
      estimate: string;
      maximum: string;
      actual: string | null;
      status: ChargeView["status"];
    }[]
  >`
    select c.estimate, c.maximum, c.actual, c.status
    from charges c
    join jobs j on j.id = c.job_id
    where j.kind = 'montage' and j.ref = ${montageId}
    order by c.created_at desc
    limit 1
  `;
  return row ? view(row) : undefined;
}
