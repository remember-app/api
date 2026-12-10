create table montage_preference_groups (
    id text primary key,
    about jsonb not null check (jsonb_typeof (about) = 'object'),
    multiple boolean not null default false,
    position integer not null default 0
);

create table montage_preferences (
    id uuid primary key default gen_random_uuid (),
    group_id text not null references montage_preference_groups (id) on delete cascade,
    about jsonb not null check (jsonb_typeof (about) = 'object'),
    prompt text not null,
    path text,
    value jsonb,
    position integer not null default 0,
    check ((path is null) = (value is null))
);

create index montage_preferences_group_idx on montage_preferences (group_id, position);
