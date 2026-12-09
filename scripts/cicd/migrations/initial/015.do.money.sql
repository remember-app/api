-- Money moves to nanodollars: one dollar is 1 000 000 000.
-- Old tokens were whole cents, so one token becomes 10 000 000.

alter table users
    add column balance bigint not null default 0,
    add column hold bigint not null default 0 check (hold >= 0);

update users
set balance = greatest(0, tokens - tokens_spend) * 10000000;

alter table users
    drop column tokens,
    drop column tokens_spend;

alter table users rename column storage_spend to storage_used;

alter table projects
    add column balance bigint not null default 0,
    add column hold bigint not null default 0 check (hold >= 0);

update projects
set balance = greatest(0, tokens - tokens_spend) * 10000000;

alter table projects
    drop column tokens,
    drop column tokens_spend;

alter table projects rename column storage_spend to storage_used;

-- Who gave money and storage to a memory, kept even after the member leaves.
create table memory_contributions (
    project_id uuid not null references projects (id) on delete cascade,
    user_id uuid not null references users (id) on delete cascade,
    money bigint not null default 0 check (money >= 0),
    storage bigint not null default 0 check (storage >= 0),
    updated_at timestamptz not null default now(),
    primary key (project_id, user_id)
);

insert into memory_contributions (project_id, user_id, money, storage)
select project_id, user_id, tokens * 10000000, storage_bytes
from project_members
where
    tokens > 0
    or storage_bytes > 0;

alter table project_members
    drop column tokens,
    drop column tokens_spend,
    drop column storage_bytes,
    drop column storage_spend;

-- A release of unused money or storage, and who got what back.
create table memory_releases (
    id uuid primary key default gen_random_uuid (),
    project_id uuid not null references projects (id) on delete cascade,
    kind text not null check (
        kind in ('money', 'storage')
    ),
    amount bigint not null check (amount >= 0),
    created_by uuid not null references users (id) on delete cascade,
    created_at timestamptz not null default now()
);

create table memory_release_shares (
    release_id uuid not null references memory_releases (id) on delete cascade,
    user_id uuid not null references users (id) on delete cascade,
    amount bigint not null check (amount >= 0),
    primary key (release_id, user_id)
);

-- Permanent storage bought with the balance. Minimum is one MiB.
create table storage_purchases (
    id uuid primary key default gen_random_uuid (),
    user_id uuid not null references users (id) on delete cascade,
    storage bigint not null check (storage >= 1048576),
    cost bigint not null check (cost >= 0),
    price bigint not null check (price >= 0),
    created_at timestamptz not null default now()
);

create index storage_purchases_user_idx on storage_purchases (user_id);

-- One quote per ordered job; settled after the job finishes.
create table charges (
    id uuid primary key default gen_random_uuid (),
    job_id bigint not null unique references jobs (id) on delete cascade,
    project_id uuid references projects (id) on delete cascade,
    user_id uuid not null references users (id) on delete cascade,
    kind text not null check (
        kind in ('montage', 'analysis')
    ),
    pay_from text not null check (
        pay_from in ('project', 'user')
    ),
    quote bigint not null check (quote >= 0),
    actual bigint check (actual >= 0),
    markup integer not null default 0 check (markup >= 0),
    status text not null default 'quoted' check (
        status in ('quoted', 'charged', 'cancelled')
    ),
    created_at timestamptz not null default now(),
    charged_at timestamptz
);

create index charges_project_idx on charges (project_id)
where
    project_id is not null;

-- The analysis jobs whose sessions count toward one charge.
create table charge_jobs (
    charge_id uuid not null references charges (id) on delete cascade,
    job_id bigint not null references jobs (id) on delete cascade,
    primary key (charge_id, job_id)
);

-- New defaults: no token prices, no markup, storage at one thousandth of a dollar per MiB.
delete from settings where key in ('analysis.price', 'montage.price');

insert into settings (key, value)
values
    (
        'invites.rewards',
        '{"sender": {"money": 500000000, "storage": 0}, "invitee": {"money": 3000000000, "storage": 1073741824}}'::jsonb
    ),
    ('billing', '{"markup": 0}'::jsonb),
    ('storage.price', '{"perMb": 1000000}'::jsonb),
    ('ai.model', '"qwen/qwen3.8-omni-flash"'::jsonb)
on conflict (key) do update
set
    value = excluded.value,
    updated_at = now();
