alter table uploads drop constraint uploads_status_check;

alter table uploads add constraint uploads_status_check check (
    status in (
        'pending',
        'uploading',
        'completed',
        'failed',
        'duplicate'
    )
);

alter table uploads add column allow_duplicate boolean not null default false;

create index uploads_duplicate_idx on uploads (updated_at) where status = 'duplicate';
