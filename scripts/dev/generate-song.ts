import { sql } from "../../src/integrations/db/index.ts";
import { downloadUrl } from "../../src/integrations/storage/s3.ts";
import { generateSong } from "../../src/services/song/generation.ts";
import type { ProjectId, UserId } from "../../src/types/id.ts";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Waiting = { status: string; storageKey: string };

async function main(): Promise<void> {
  const [project, secondsRaw, ...wish] = process.argv.slice(2);
  if (!project || !secondsRaw) {
    throw new Error("usage: generate-song <project-id> <seconds> [wish]");
  }
  if (!uuid.test(project)) throw new Error(`not a project id: ${project}`);
  const seconds = Number(secondsRaw);
  const prompt = wish.join(" ").trim() || null;

  const [admin] = await sql<{ userId: UserId }[]>`
    select user_id as "userId"
    from project_members
    where project_id = ${project} and role = 'admin'
    order by joined_at
    limit 1
  `;
  if (!admin) throw new Error(`project ${project} has no admin`);

  const result = await generateSong(project as ProjectId, admin.userId, {
    seconds,
    prompt,
    payFrom: "project",
  });
  if ("denial" in result) throw new Error(`generation refused: ${JSON.stringify(result)}`);

  console.log(
    `song ${result.song.id}, job ${result.jobId}, ${seconds}s, estimate ${result.charge.estimate}, maximum ${result.charge.maximum}`,
  );

  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    const [row] = await sql<Waiting[]>`
      select s.status, m.storage_key as "storageKey"
      from songs s join media_items m on m.id = s.original_id
      where s.id = ${result.song.id}
    `;
    if (row?.status === "ready") {
      console.log(`ready: ${await downloadUrl(row.storageKey, 3600)}`);
      return;
    }
    if (row?.status === "failed") throw new Error("generation failed");
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  throw new Error("generation is still running after 10 minutes");
}

main()
  .catch((error) => {
    console.error("generate-song failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
