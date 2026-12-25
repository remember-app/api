alter table uploads drop constraint uploads_file_check;

alter table uploads add constraint uploads_file_check check (
    jsonb_typeof(file) = 'object'
    and file ? 'name'
    and file ? 'format'
    and file ? 'bytes'
    and (file->>'bytes')::numeric >= 0
);
