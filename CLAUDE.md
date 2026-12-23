# Corner Basket (Inventory Tracker)

Small convenience store owners keep a list of products, record stock coming in and going out, and see what is running low.
Anyone can sign up with email and password. Each user only ever sees their own data.

Source of truth: [docs/PRD.md](docs/PRD.md). Read it before building any feature.

## Tech stack
- React + Vite, react-router-dom
- Supabase (database and login)
- Deployed on Vercel

## Commands
- `npm run dev`: start the dev server
- `npm run build`: production build
- `npm run lint`: check the code

## Build order
1. All screens with fake data first. No Supabase calls yet.
2. Then Supabase: tables and Row Level Security, login, and real data in place of the fake data.

## Folder structure
- `src/pages/`: one file per screen, named `SomethingPage.jsx`
- `src/components/`: reusable pieces, one component per file
- `src/data/api.js`: the only place that reads or writes data (fake or real)
- `src/data/fakeData.js`: all fake data (only `api.js` imports it). Deleted when Supabase is in.
- `src/data/supabase.js`: the Supabase client (added in step 2)
- `src/utils/`: plain helpers with no UI (money, status, CSV, hooks)
- `supabase/setup.sql`: all database setup (tables, RLS, functions)
- `docs/`: the PRD and other notes

## Naming
- Components and pages: PascalCase, file name matches the component (`ProductRow.jsx`).
- Helpers and hooks: camelCase (`money.js`, `useSession.js`).
- Database tables and columns: snake_case. Every table starts with `inventory_`.
- Money fields end in `_cents` (`cost_cents`, `price_cents`).

## Rules
- Never put keys in code. They live in `.env.local` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Never commit `.env.local`. It is ignored by `.gitignore` (the `*.local` rule); keep it that way.
- Never edit `dist`.
- Keep components small, one per file.
- Ask me before adding new npm packages.
- Desktop first, but every screen must work on phones.
- White background, dark navy text, one accent colour.

## Data
- The Supabase project is shared with other apps. Every new table must start with `inventory_`. Never create, change, or drop any table that does not start with `inventory_`. That includes `notes`, `profiles`, `links`, `barbers`, `services`, `bookings`, `owners`, `business_profiles`, `clients`, `invoices` and `invoice_items`, and anything else already there.
- This app's tables: `inventory_products`, `inventory_stock_changes`. All need Row Level Security so users only touch their own rows.
- All data, fake or real, goes through `src/data/api.js`. The database setup goes in `supabase/setup.sql`.
- Store money as whole cents (integers). Show it in CAD, like $1,234.50.
- Quantity is a whole number and can never go below 0. Enforce this in the database too, not only in the UI.
- Quantity only changes through a history entry, never by editing the product. The edit form has no quantity field. The quantity update and its history row are saved together in one database function, so one can't happen without the other.
- History entry types: `opening`, `sold`, `received`, `correction`, `undo`. Each row stores the signed change (`+10`, `-3`) and an optional note.
- Creating a product with opening stock above 0 saves the product and an `opening` entry together in one database function.
- Correction: the user enters the counted quantity; the database function works out the difference and stores that.
- Undo: only the product's most recent entry, and only if it is `sold`, `received` or `correction`. The undo is a new `undo` row with the opposite change that points to the row it reverses. History rows are never edited or deleted. Check "is it still the latest entry?" inside the database function, not just in the UI.
- Deleting a product deletes its history too (`on delete cascade`).
- Categories are a fixed list kept in one place in code (`src/utils/categories.js`) and enforced by a check in the database: Drinks, Snacks, Candy, Dairy, Bakery, Frozen, Grocery, Household, Personal care, Other.
- SKU: trim it and save it in uppercase. Unique per user only when it is filled in (several products can have no SKU). Store an empty SKU as `null`.
- Low-stock level: whole number, minimum 0, default 5.
- Status (In stock, Low, Out) is calculated, never stored. Out (0) wins over Low. With a low-stock level of 0 a product is never Low.
- Profit per item (sell minus cost) is calculated, never stored. Sell below cost shows a warning but is allowed.
- Totals always use all products, not the filtered list.
- CSV export: columns Name, SKU, Category, Supplier, Quantity, Low-stock level, Status, Cost price, Sell price, Stock value at cost. Prices as plain dollars (`12.50`, no `$`). Quote fields that contain commas, quotes or line breaks (double any quotes inside), and prefix text starting with `=`, `+`, `-` or `@` with `'` so Excel doesn't run it as a formula.
