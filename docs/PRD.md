# Corner Basket: inventory tracker (v1)

## Who it's for
The owner of a small convenience store who needs to know what is running out.

## What users can do
- Sign up and log in. Each user sees only their own products.
- Add, edit and delete products: name, SKU (optional, unique per user), category, supplier, cost price, sell price, quantity, low-stock level.
- Change stock with "Sold", "Received" and "Correction". Every change is saved in a history with date, amount and optional note.
- See a status on each product: In stock, Low (quantity at or below the low-stock level), Out (0).
- Search by name or SKU, filter by category and status, sort by name or quantity.
- See totals at the top: products, low, out, and stock value at cost.
- Export the filtered list as a CSV file that opens in Excel.

## Rules
- Quantity can never go below 0.
- Quantity only changes through a stock change, never by editing the product. The product and its history are saved together.
- An accidental stock change can be undone, and the undo also shows in the history.
- Money is CAD, stored in cents.
- CSV: handle commas and quotes correctly, and make text starting with = + - or @ safe so Excel doesn't run it as a formula.

## Details

### Products
- **Category**: required, picked from a fixed list: Drinks, Snacks, Candy, Dairy, Bakery, Frozen, Grocery, Household, Personal care, Other.
- **Supplier**: optional free text. No supplier filter.
- **SKU**: optional. Spaces are trimmed and it is saved in uppercase, so "abc1" and "ABC1" are the same SKU. It must be unique per user, but any number of products may have no SKU.
- **Low-stock level**: required, whole number, default 5, minimum 0. With 0 the product never shows Low, only Out when it reaches 0.
- **Sell price**: shown on the product. The product page also shows profit per item (sell price minus cost price). If the sell price is below cost, show a warning but still allow saving. No profit totals in v1.

### Adding and editing
- The add form has an "Opening stock" field (default 0). If it is above 0, it is saved as the product's first history entry, with the type "Opening stock".
- The edit form has no quantity field.

### Stock changes
- **Sold** and **Received**: the user types an amount (a whole number above 0). Sold can't take quantity below 0.
- **Correction**: the user types the actual count ("I counted 12") and the app works out the difference and saves that.
- A note is optional on every change.

### Undo
- Only the most recent change of each product can be undone, with no time limit. Because it is always the latest change, undoing it can never push quantity below 0.
- The undo is added to the history as its own entry. Nothing is edited or removed from the history.
- "Opening stock" entries and undo entries can't be undone. So if the most recent entry is one of these, the product has nothing to undo.

### History
- Shown only on each product's own page, newest first. No combined history across products in v1.

### Deleting
- Deleting a product permanently deletes it and its whole history, after a confirmation that says so. No archive in v1.

### Totals and list
- The totals at the top (products, low, out, stock value at cost) always cover all products, whatever the filters.
- When a search or filter is on, show "Showing X of Y products" above the list.

### CSV export
- Exports the currently filtered list.
- Columns, in order: Name, SKU, Category, Supplier, Quantity, Low-stock level, Status, Cost price, Sell price, Stock value at cost.
- Prices are in dollars with two decimals, like 12.50, without a $ sign.

## Not in v1
Barcode scanning, multiple stores, staff accounts, purchase orders, email alerts, CSV import, archiving products, combined history, profit totals.
