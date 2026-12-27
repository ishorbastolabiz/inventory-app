# Corner Basket

An inventory tracker for small shops. Keep a list of products, record stock coming in and going out,
and see what is running low.

**Live:** https://inventory-app-mu-topaz.vercel.app

## Who it's for

Owners of small convenience stores who need to know what is running out. Anyone can sign up, and each
user sees only their own products.

## Features

- Add, edit and delete products with a category, supplier, SKU, cost and sell price
- Record stock as sold, received or corrected after a count, with an optional note
- Full stock history for each product, and undo for the latest change
- In stock, Low and Out labels, based on a level you set for each product
- Search, filter and sort, with totals for products, low stock and stock value
- Export the filtered list to CSV

## How it's built

- React and Vite, with plain CSS
- Supabase for the database and login
- Vercel for hosting

All reads and writes go through `src/data/api.js`. The database tables, rules and functions are in
`supabase/setup.sql`. The plan is in [docs/PRD.md](docs/PRD.md), and ideas for the next version are in
[docs/V2.md](docs/V2.md).

## Run it

You need Node.js 22.12 or newer and a Supabase project.

1. Run `npm install`.
2. Create a file called `.env.local` with these two settings from your Supabase project. Use the
   publishable key, never a secret key.

   ```
   VITE_SUPABASE_URL=
   VITE_SUPABASE_PUBLISHABLE_KEY=
   ```

3. Run `supabase/setup.sql` once in the Supabase SQL Editor.
4. Run `npm run dev`.

`npm run build` makes the live version, and `npm run lint` checks the code.

To host it on Vercel, add the same two settings as environment variables. Also change the Supabase
address in `vercel.json` to your own, or the browser will block the app from reaching it.

## How the data is protected

- **Users are kept apart.** Row Level Security in the database limits every user to their own products
  and history.
- **Stock can't be changed without a record.** Quantities change only through database functions that
  save the history entry at the same time. The app can't edit history or take stock below zero.
- **The browser is restricted.** Security headers let the live site load only its own files and contact
  only its Supabase project.
- **CSV exports are safer to open.** Text that looks like a formula is turned into plain text.
- **No secret keys are used.** The publishable key is meant to be public.
