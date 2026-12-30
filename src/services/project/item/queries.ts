import { sql } from "../../../integrations/db/index.ts";
import { type Cursor, type CursorPage, cursorPage } from "../../../pagination.ts";
import type { MediaId, ProjectId, ProjectItemId, UserId } from "../../../types/id.ts";
import type { ProjectItem } from "../../../types/project.ts";

/** Необработанный кадр (без превью) видит только загрузивший его: остальным показывать нечего. */
export function itemVisibleTo(item: ProjectItem, viewerId: UserId): boolean {
  return item.uploadedBy === viewerId || item.previewsIds !== null;
}

type ItemRow = ProjectItem;
type ListedItemRow = ProjectItem & { sortAt: Date };

const itemColumns = sql`
  pi.id,
  pi.kind,
  pi.original_id as "originalId",
  pi.compressed_id as "compressedId",
  pi.previews_ids as "previewsIds",
  pi.project_id as "projectId",
  pi.uploaded_by as "uploadedBy",
  pi.comment,
  pi.analysis,
  pi.created_at as "createdAt",
  coalesce(
    array(
      select l.label_id
      from project_item_labels l
      where l.project_item_id = pi.id
      order by l.label_id
    ),
    '{}'
  ) as "labelIds"
`;

/**
 * Порядок галереи — по дате съёмки (как на экране): от новых к старым, при равных датах
 * по идентификатору. Курсор идёт по той же паре, поэтому страницы не перетасовываются.
 */
export async function listItems(
  projectId: ProjectId,
  viewerId: UserId,
  limit: number,
  after: Cursor | null,
): Promise<CursorPage<ProjectItem>> {
  const rows = await sql<ListedItemRow[]>`
    select listed.*
    from (
      select
        ${itemColumns},
        date_trunc(
          'milliseconds',
          coalesce(nullif(media.meta->>'at', '')::timestamptz, pi.created_at)
        ) as "sortAt"
      from project_items pi
      join media_items media on media.id = pi.original_id
      where pi.project_id = ${projectId}
        and (pi.uploaded_by = ${viewerId} or pi.previews_ids is not null)
    ) listed
    where (
      ${after?.at ?? null}::timestamptz is null
      or (listed."sortAt", listed.id)
        < (${after?.at ?? null}::timestamptz, ${after?.id ?? null}::uuid)
    )
    order by listed."sortAt" desc, listed.id desc
    limit ${limit + 1}
  `;
  return cursorPage(rows, limit, (item) => ({ at: item.sortAt, id: item.id }));
}

export async function getItem(
  projectId: ProjectId,
  itemId: ProjectItemId,
): Promise<ProjectItem | undefined> {
  const [row] = await sql<ItemRow[]>`
    select ${itemColumns}
    from project_items pi
    where pi.project_id = ${projectId} and pi.id = ${itemId}
  `;
  return row;
}

export async function getItems(
  projectId: ProjectId,
  itemIds: ProjectItemId[],
): Promise<ProjectItem[]> {
  if (itemIds.length === 0) return [];
  return sql<ItemRow[]>`
    select ${itemColumns}
    from project_items pi
    where pi.project_id = ${projectId} and pi.id = any(${itemIds}::uuid[])
  `;
}

export async function getItemByMedia(
  projectId: ProjectId,
  mediaId: MediaId,
): Promise<ProjectItem | undefined> {
  const [row] = await sql<ItemRow[]>`
    select ${itemColumns}
    from project_items pi
    where pi.project_id = ${projectId} and pi.original_id = ${mediaId}
  `;
  return row;
}

export async function countItems(projectId: ProjectId): Promise<number> {
  const [row] = await sql<{ count: number }[]>`
    select count(*)::int as count from project_items where project_id = ${projectId}
  `;
  return row?.count ?? 0;
}
