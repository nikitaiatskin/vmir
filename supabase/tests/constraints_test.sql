-- Data rules behind acceptance criteria (run with `supabase test db`).
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email, aud, role)
values ('33333333-3333-3333-3333-333333333333', 'c@test.dev', 'authenticated', 'authenticated');
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';

-- AC-3.5.2: one size per brand (case-insensitive) and category
insert into public.brand_sizes (brand, category, size) values ('Zara', null, 'M');
insert into public.brand_sizes (brand, category, size) values ('Zara', 'shoes', '39');
select throws_ok(
  $$ insert into public.brand_sizes (brand, category, size) values ('zara', null, 'L') $$,
  '23505', null, 'AC-3.5.2: duplicate brand-wide size is rejected');
select throws_ok(
  $$ insert into public.brand_sizes (brand, category, size) values ('ZARA', 'shoes', '40') $$,
  '23505', null, 'AC-3.5.2: duplicate brand + category size is rejected');

-- AC-1.7.3: deleting an item removes its wears and its places in outfits
insert into public.items (id, category, photo_path)
values ('cccccccc-0000-0000-0000-000000000001', 'top', '33333333-3333-3333-3333-333333333333/a.jpg');
insert into public.outfits (id, name) values ('cccccccc-0000-0000-0000-000000000002', 'Office');
insert into public.outfit_items (outfit_id, item_id, x, y)
values ('cccccccc-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000001', 0.5, 0.5);
insert into public.wears (item_id, outfit_id)
values ('cccccccc-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002');
delete from public.items where id = 'cccccccc-0000-0000-0000-000000000001';
select is((select count(*) from public.wears)::int, 0, 'AC-1.7.3: wears are deleted with the item');
select is((select count(*) from public.outfit_items)::int, 0, 'AC-1.7.3: outfit places are deleted with the item');
select is((select count(*) from public.outfits)::int, 1, 'AC-1.7.3: the outfit itself stays');

select * from finish();
rollback;
