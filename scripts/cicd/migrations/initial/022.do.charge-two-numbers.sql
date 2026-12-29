-- Две суммы начисления: ориентир для показа и жёсткий максимум для удержания и списания.
-- У старых записей ориентир равен максимуму.

alter table charges rename column quote to maximum;

alter table charges add column estimate bigint;

update charges set estimate = maximum;

alter table charges alter column estimate set not null;

alter table charges
add constraint charges_estimate_check check (
    estimate >= 0
    and estimate <= maximum
);
