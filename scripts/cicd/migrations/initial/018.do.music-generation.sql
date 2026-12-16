-- Генерация музыки: песня существует с первой секунды заказа, файл появляется позже.
alter table songs
    add column status text not null default 'ready'
        check (status in ('generating', 'ready', 'failed')),
    add column prompt text check (
        prompt is null
        or char_length(prompt) <= 2000
    );

-- Пожелание организатора — вход генерации, а не описание готовой песни.

alter table jobs drop constraint jobs_kind_check;

alter table jobs
add constraint jobs_kind_check check (
    kind in (
        'media_derive',
        'media_analysis',
        'montage',
        'song_generation'
    )
);

alter table charges drop constraint charges_kind_check;

alter table charges
add constraint charges_kind_check check (
    kind in (
        'montage',
        'analysis',
        'generation'
    )
);
