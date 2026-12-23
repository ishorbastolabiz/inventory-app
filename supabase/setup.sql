-- Corner Basket: database setup.
--
-- Run this ONCE: Supabase dashboard > SQL Editor > New query > paste everything > Run.
--
-- This project is shared with other apps. The script only creates things whose names start with
-- "inventory_" and never changes or drops anything. Everything sits between "begin" and "commit",
-- so it is all or nothing: if an inventory_ name is already taken, it stops and nothing is saved.

begin;

-- ---------------------------------------------------------------------------------------------
-- 1. PRODUCTS: one row per product.
-- The "check" lines are rules the database refuses to break, whatever the app sends.
-- ---------------------------------------------------------------------------------------------
create table public.inventory_products (
  id uuid primary key default gen_random_uuid(),
  -- The owner. Deleting a user's account also deletes their products.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (btrim(name) <> '' and char_length(name) <= 120),
  -- Optional. Always saved trimmed and in capitals; "no SKU" is null, never an empty text.
  sku text check (sku <> '' and sku = upper(btrim(sku)) and char_length(sku) <= 40),
  -- Same list as src/utils/categories.js.
  category text not null check (category in (
    'Drinks', 'Snacks', 'Candy', 'Dairy', 'Bakery',
    'Frozen', 'Grocery', 'Household', 'Personal care', 'Other'
  )),
  supplier text check (char_length(supplier) <= 120),
  -- Money in whole cents: 1250 means $12.50.
  cost_cents integer not null check (cost_cents >= 0),
  price_cents integer not null check (price_cents >= 0),
  low_stock_level integer not null default 5 check (low_stock_level >= 0),
  quantity integer not null default 0 check (quantity >= 0),
  created_at timestamptz not null default now()
);

-- A user can't have the same SKU twice ("abc1" and "ABC1" count as the same).
-- Two different users can, and any number of products can have no SKU.
create unique index inventory_products_user_sku_key
  on public.inventory_products (user_id, upper(sku));

-- ---------------------------------------------------------------------------------------------
-- 2. HISTORY: one row per stock change. Rows are only ever added.
-- ---------------------------------------------------------------------------------------------
create table public.inventory_stock_changes (
  -- Counts up, so the highest id of a product is its latest change.
  id bigint generated always as identity primary key,
  -- Deleting a product also deletes its history.
  product_id uuid not null references public.inventory_products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('opening', 'sold', 'received', 'correction', 'undo')),
  -- The signed change: +10 received, -3 sold.
  change integer not null check (change <> 0),
  quantity_after integer not null check (quantity_after >= 0),
  note text check (char_length(note) <= 200),
  -- For an undo: the row it reverses. "unique" means a row can only be undone once.
  reverses_id bigint unique references public.inventory_stock_changes (id),
  created_at timestamptz not null default clock_timestamp(),
  check (type <> 'sold' or change < 0),
  check (type not in ('opening', 'received') or change > 0),
  check ((type = 'undo') = (reverses_id is not null))
);

-- Makes "this product's history, newest first" fast.
create index inventory_stock_changes_product_idx
  on public.inventory_stock_changes (product_id, id desc);
create index inventory_stock_changes_user_idx
  on public.inventory_stock_changes (user_id);

-- ---------------------------------------------------------------------------------------------
-- 3. WHO CAN DO WHAT
-- "anon" is a logged-out visitor, "authenticated" is a logged-in user.
-- First take every right away, then give back only what the app needs.
-- ---------------------------------------------------------------------------------------------
alter table public.inventory_products enable row level security;
alter table public.inventory_stock_changes enable row level security;

revoke all on public.inventory_products from public, anon, authenticated;
revoke all on public.inventory_stock_changes from public, anon, authenticated;

-- Products can be read, deleted and edited, but "quantity" is left out of the editable columns.
-- There is no right to insert: new products go through inventory_create_product below.
grant select, delete on public.inventory_products to authenticated;
grant update (name, sku, category, supplier, cost_cents, price_cents, low_stock_level)
  on public.inventory_products to authenticated;

-- History can only be read.
grant select on public.inventory_stock_changes to authenticated;

-- Row Level Security: the rights above only work on rows that belong to the logged-in user.
create policy inventory_products_select_own on public.inventory_products
  for select to authenticated using ((select auth.uid()) = user_id);
create policy inventory_products_update_own on public.inventory_products
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy inventory_products_delete_own on public.inventory_products
  for delete to authenticated using ((select auth.uid()) = user_id);
create policy inventory_stock_changes_select_own on public.inventory_stock_changes
  for select to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------------------------
-- 4. FUNCTIONS: the only way to change a quantity or add history.
--
-- "security definer" lets a function write where the user can't. That is why each one checks
-- that the product belongs to the logged-in user (auth.uid()).
-- A function saves everything or nothing, so quantity and history always match.
-- ---------------------------------------------------------------------------------------------

-- Internal helper: changes the quantity and adds the history row. The app can't call it.
--
-- "for update" locks the product. If two sales arrive together, the second waits for the first
-- to finish and then sees the new quantity. So both count, and stock never goes below 0.
create function public.inventory_add_change(
  p_product_id uuid,
  p_type text,
  p_change integer,
  p_note text default null,
  p_reverses_id bigint default null
) returns public.inventory_stock_changes
language plpgsql security definer set search_path = ''
as $$
declare
  v_quantity integer;
  v_entry public.inventory_stock_changes;
begin
  select quantity into v_quantity
    from public.inventory_products
    where id = p_product_id and user_id = auth.uid()
    for update;
  if not found then
    raise exception 'This product no longer exists.';
  end if;

  if v_quantity + p_change < 0 then
    raise exception 'Not enough stock. %',
      case when v_quantity = 0 then 'There are none left.' else format('Only %s left.', v_quantity) end;
  end if;

  update public.inventory_products
    set quantity = v_quantity + p_change
    where id = p_product_id;

  insert into public.inventory_stock_changes
      (product_id, user_id, type, change, quantity_after, note, reverses_id)
    values
      (p_product_id, auth.uid(), p_type, p_change, v_quantity + p_change,
       nullif(btrim(p_note), ''), p_reverses_id)
    returning * into v_entry;
  return v_entry;
end;
$$;

-- Add a product. Opening stock above 0 is saved with it as its first history row.
create function public.inventory_create_product(
  p_name text,
  p_sku text,
  p_category text,
  p_supplier text,
  p_cost_cents integer,
  p_price_cents integer,
  p_low_stock_level integer,
  p_opening_stock integer default 0
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Please log in again.';
  end if;
  if p_opening_stock is null or p_opening_stock < 0 then
    raise exception 'Opening stock must be a whole number, 0 or more.';
  end if;

  insert into public.inventory_products
      (user_id, name, sku, category, supplier, cost_cents, price_cents, low_stock_level)
    values
      (auth.uid(), btrim(p_name), nullif(upper(btrim(p_sku)), ''), p_category,
       nullif(btrim(p_supplier), ''), p_cost_cents, p_price_cents, p_low_stock_level)
    returning id into v_id;

  if p_opening_stock > 0 then
    perform public.inventory_add_change(v_id, 'opening', p_opening_stock);
  end if;
  return v_id;
end;
$$;

-- Sold: takes stock away.
create function public.inventory_record_sold(p_product_id uuid, p_amount integer, p_note text default null)
returns public.inventory_stock_changes
language plpgsql security definer set search_path = ''
as $$
begin
  if p_amount is null or p_amount < 1 then
    raise exception 'Enter a whole number above 0.';
  end if;
  return public.inventory_add_change(p_product_id, 'sold', -p_amount, p_note);
end;
$$;

-- Received: adds stock.
create function public.inventory_record_received(p_product_id uuid, p_amount integer, p_note text default null)
returns public.inventory_stock_changes
language plpgsql security definer set search_path = ''
as $$
begin
  if p_amount is null or p_amount < 1 then
    raise exception 'Enter a whole number above 0.';
  end if;
  return public.inventory_add_change(p_product_id, 'received', p_amount, p_note);
end;
$$;

-- Correction: the user sends what they counted, and the difference is worked out here.
create function public.inventory_record_correction(p_product_id uuid, p_counted integer, p_note text default null)
returns public.inventory_stock_changes
language plpgsql security definer set search_path = ''
as $$
declare
  v_quantity integer;
begin
  if p_counted is null or p_counted < 0 then
    raise exception 'Enter a whole number, 0 or more.';
  end if;

  -- Lock first, so the quantity can't change between reading it and saving the difference.
  select quantity into v_quantity
    from public.inventory_products
    where id = p_product_id and user_id = auth.uid()
    for update;
  if not found then
    raise exception 'This product no longer exists.';
  end if;
  if p_counted = v_quantity then
    raise exception 'The quantity is already %.', v_quantity;
  end if;
  return public.inventory_add_change(p_product_id, 'correction', p_counted - v_quantity, p_note);
end;
$$;

-- Undo: adds a new row with the opposite change. Only for the product's latest change, and only
-- if that is a sale, a delivery or a correction.
create function public.inventory_undo_change(p_change_id bigint)
returns public.inventory_stock_changes
language plpgsql security definer set search_path = ''
as $$
declare
  v_entry public.inventory_stock_changes;
  v_latest_id bigint;
begin
  select * into v_entry
    from public.inventory_stock_changes
    where id = p_change_id and user_id = auth.uid();
  if not found then
    raise exception 'This change no longer exists.';
  end if;

  -- Lock the product first, then check that nothing newer was saved in the meantime.
  perform 1 from public.inventory_products
    where id = v_entry.product_id and user_id = auth.uid()
    for update;
  select max(id) into v_latest_id
    from public.inventory_stock_changes
    where product_id = v_entry.product_id;
  if v_latest_id is distinct from p_change_id then
    raise exception 'Only the most recent change can be undone.';
  end if;
  if v_entry.type not in ('sold', 'received', 'correction') then
    raise exception 'This entry can''t be undone.';
  end if;

  return public.inventory_add_change(v_entry.product_id, 'undo', -v_entry.change, null, v_entry.id);
end;
$$;

-- Who may call the functions: logged-in users only, and nobody for the internal helper.
revoke all on function
  public.inventory_add_change(uuid, text, integer, text, bigint),
  public.inventory_create_product(text, text, text, text, integer, integer, integer, integer),
  public.inventory_record_sold(uuid, integer, text),
  public.inventory_record_received(uuid, integer, text),
  public.inventory_record_correction(uuid, integer, text),
  public.inventory_undo_change(bigint)
from public, anon, authenticated;

grant execute on function
  public.inventory_create_product(text, text, text, text, integer, integer, integer, integer),
  public.inventory_record_sold(uuid, integer, text),
  public.inventory_record_received(uuid, integer, text),
  public.inventory_record_correction(uuid, integer, text),
  public.inventory_undo_change(bigint)
to authenticated;

commit;
