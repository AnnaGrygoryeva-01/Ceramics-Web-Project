# Anna Gry Ceramics

An online shop for my hand-painted ceramics and traditional Petrykivka brushes, designed and built from scratch.

**Live site: [annagryceramics.com](https://annagryceramics.com)**

![The shop page, with a card for each collection](docs/screenshots/shop.jpg)

| Petrykivka brushes: one page for single brushes and sets | On a phone |
| --- | --- |
| ![The brushes page, with "Bundle of 2" showing while the pointer is over two brushes](docs/screenshots/brushes.jpg) | ![The brushes page on a phone](docs/screenshots/brushes-phone.jpg) |

![The Christmas collection, with sold-out ornaments on a snowy background](docs/screenshots/christmas.jpg)

## What it does

- **Collections and products** with photo carousels, sorting by price or availability, and a "Shop All" mix of everything
- **One-of-a-kind pieces**: each ornament design comes in several individually photographed pieces, and the customer picks the exact one they'll receive
- **Brush sets**: choose a single brush or a set of two or three, then the size of each brush. A set uses up the stock of the brushes picked for it
- **Cart and checkout** with Stripe's embedded payment form, UK delivery priced at checkout, and free delivery over £30
- **Stock that can't sell twice**: a piece is held while someone is paying, and released if they don't
- **Waitlists** for upcoming collections, with a confirmation email, an optional, unticked-by-default box for promotional emails, and a signed unsubscribe link that also works with Gmail's one-click Unsubscribe button
- **Contact form** that emails me through Resend
- **A private admin area** at a secret address, behind a login: orders to post with each customer's address, marking orders shipped, customers and their totals, waitlist signups, and adding or editing products, one-of-a-kind pieces, sets and collections. Photos are cropped in the browser to the exact shape of the shop's frames before uploading, products can have several photos, and products and collections can be put in any order. Changes show in the shop straight away
- **Link previews**: every product and collection has its own generated share image (photo, name and price on the site's colours), so links shared on WhatsApp, Instagram or iMessage show a proper preview
- **Light and dark themes**, a snowy background on the Christmas pages, and a layout that works from phones to wide screens
- **Privacy page** written to match what the code actually collects

## Tech stack

| | |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components, Server Actions), React 19, TypeScript |
| Styling | Sass, hand-written, no UI library |
| Payments | Stripe Embedded Checkout and signed webhooks |
| Database | Turso (hosted libSQL/SQLite) with Drizzle ORM |
| Email | Resend |
| Testing | Vitest, React Testing Library, real temporary databases |
| Hosting | Docker image on DigitalOcean App Platform (London) |

## Case study

### The problem

I make ceramics by hand: Christmas ornaments, floral pieces, and the brushes used for Petrykivka, a Ukrainian folk painting style recognised by UNESCO. Many pieces are one of a kind, so the shop has to say exactly which piece you're buying, and must never sell the same piece to two people. I wanted a site that feels like the work itself, calm and hand-made, rather than a marketplace template.

### Key decisions

**Never selling a piece twice.** With one-of-a-kind stock, two people paying for the last ornament at the same moment is a real risk. When checkout starts, the server prices the order from the product files, never trusting prices from the browser. It then checks stock and saves the order as *pending* in a single database transaction, so two orders can't both pass the check. A pending order holds its pieces for 35 minutes: Stripe's payment session lasts 30, and the extra five cover a late message from Stripe. A signed webhook from Stripe then marks the order paid or cancelled. Webhooks can be repeated, so recording one twice changes nothing.

**Where the products live.** Products started in the database, then moved into JSON files in the repository, which were easy to review and kept the shop buildable without a database. Once I wanted to add and edit products myself from an admin page, they moved back into the database. Because the shop reads products through one small interface, the move didn't touch the pages, the cart or checkout: a database store replaced the file reader, reusing its logic, and a test imports the real files and checks every product comes back unchanged. Reads are cached and each admin save refreshes the cache, so the shop stays fast and changes show immediately. Stock is stored as how many were made; the shop and the admin show that minus what orders hold.

**A safe admin.** The admin lives at a secret address, but that only hides the door: every page, form and upload checks a signed login cookie, which is HTTP-only, strict about other sites, sent only to the admin's address, and expires after 12 hours. The password is stored only as a salted scrypt hash, wrong guesses are rate-limited, and logged-out requests never receive any data. Every edit is checked against the whole catalogue before it's saved, so the shop can't be left with a missing price or a set pointing at a deleted product. Uploaded photos are shrunk in the browser, then re-saved on the server, which also removes hidden details such as where a photo was taken.

**Separating the shop's rules from the services.** The server code is organised so the business rules don't depend on Stripe, Turso or Next.js. The rules are pricing an order, checking stock and placing an order. They talk to small interfaces ("ports") such as an order store or a payment gateway, and the real services plug in behind them. This keeps the important logic easy to test, and a service could be swapped without touching it.

```mermaid
flowchart LR
  Browser -->|add to cart, check out| App[Next.js app]
  App -->|price, check stock, save pending order| DB[(Turso)]
  App -->|create payment session| Stripe
  Browser -->|pays in embedded form| Stripe
  Stripe -->|signed webhook: paid or expired| App
  App -->|mark order paid or cancelled| DB
  Files[Product JSON files] --> App
```

**Designing around the products.** The brushes started as five separate product cards. That made sense to the code but not to customers. I rebuilt them as a single page: the photos on the left, and a choice of single brush or set on the right. The photos have hover labels that name each size and bundle, so a customer can see what "medium" or "set of two" means. For the Christmas collection I built an old window out of slices of one picture, so it could stretch to any number of panes. It looked lovely, but it made the products harder to see, so I replaced it with the same clean cards as the rest of the shop.

**Spam and privacy.** The contact and waitlist forms each have a hidden field that only bots fill in. On top of that, the waitlist ignores forms sent faster than a person could type and limits signups per visitor and per day. Bots are told they succeeded, so they don't learn to try another way. Promotional emails need an explicit tick, and the moment of consent is stored. Every email has an unsubscribe link signed with a secret key, so nobody can unsubscribe someone else by editing it, and no tokens need storing. The link opens a page with a button rather than unsubscribing straight away, because some email services open every link to scan it. The privacy page lists exactly what's collected and why.

### Challenges

- **A 512 MB server.** The site runs on DigitalOcean's smallest instance. Resizing several photos at once got the container killed for running out of memory. I tuned the image library's threads and Node's memory limits in the Dockerfile so it fits comfortably.
- **Photos from a phone.** iPhone photos are HEIC, which most browsers can't display. I convert them to JPEG and let Next.js serve them at the right size for each screen.
- **Small interaction details.** A card that flips on hover kept jittering, because the hover was attached to the card itself, which is edge-on halfway through the flip. Moving the hover to a still frame around the card fixed it.

### What I'd do next

- "Back in stock" alerts for sold-out pieces
- Automatic tests on every pull request, plus an end-to-end test of the full checkout with a Stripe test card
- The floral collection and the gallery, both currently "coming soon"

## Project structure

```
src/
  app/              Pages, API routes and server actions (Next.js App Router)
  components/       React components: product photos, cart buttons, forms
  data/             Collections and products as JSON, delivery prices
  lib/              Code shared by the browser and server: cart, formatting
  server/
    domain/         Pure rules: pricing an order, what stock an order needs
    application/    Use cases: place an order, record a payment, join a waitlist
    ports/          Interfaces the use cases depend on
    adapters/       Turso (Drizzle), Stripe, Resend and the JSON product files
    composition.ts  Plugs the adapters into the ports
  test/             Test helpers and fixtures
src/app/admin/      The admin pages, reached only at the secret path (see src/proxy.ts)
scripts/            stock report, the one-time product import, and making an admin password
```

## Running it locally

You'll need Node.js 24, and test keys from Stripe and Resend for checkout and email. Development uses a local SQLite file rather than the live database, so trying things out in the admin never changes the real shop.

```bash
npm install
cp .env.example .env   # then fill in the keys
echo "DATABASE_URL=file:./local.db" > .env.development.local
DATABASE_URL=file:./local.db npm run db:push      # create the tables
DATABASE_URL=file:./local.db npx tsx scripts/import-catalogue.ts   # copy in the products
npm run dev            # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm test` | Runs the test suite |
| `npm run coverage` | Runs the tests with a coverage report |
| `npm run lint` | Checks the code with ESLint |
| `npm run db:push` | Applies schema changes to the database (there are no migration files) |
| `npm run db:studio` | Opens Drizzle Studio to browse orders and waitlist signups |
| `npm run db:import` | Copies the products from the JSON files into an empty database, once |
| `npm run admin:password` | Makes a new admin password and the hash to put in `.env` |
| `npm run stock` | Prints what's left of every product |

To test Stripe payments locally, forward webhooks with `stripe listen --forward-to localhost:3000/api/stripe/webhook` and use Stripe's test cards.

## Testing

346 tests across 45 files cover the pieces where a mistake would cost money or trust:

- **Pricing and stock rules**: sets, one-of-a-kind pieces, delivery, free delivery over £30
- **Database stores** run against a real SQLite database in a temporary file, created from the same schema as production, so tests never touch the live data. They check that the last piece can only be ordered once and that a repeated message from Stripe changes nothing
- **API routes and server actions**: checkout, the Stripe webhook (including forged messages), the contact form and waitlist (including the spam checks), and unsubscribing
- **The admin**: password hashing and signed logins (expired, forged and extended ones are refused), every catalogue edit checked against the whole shop, stock shown as what's left, photo processing (which strips where a photo was taken), and the crop maths
- **Moving the catalogue into the database**: the real product files are imported into a test database and read back unchanged
- **Components**: the cart, add-to-cart limits, option pickers, the photo carousel (pieces and extra photos) and the gallery
- **The real product files** are checked for mistakes, such as a missing photo or invalid stock, before every deploy

## Deployment

`./build-push.sh` runs the tests, builds a Docker image and pushes it to Docker Hub. `./deploy.sh` puts a chosen image live on DigitalOcean App Platform with the settings in `.do/app.json`. Each image has its own tag, so rolling back is `./deploy.sh <previous-tag>`.

## Thanks

Thanks to [Vorashil Farzaliyev](https://github.com/Vorashil) for the Docker and DigitalOcean deployment setup and early backend work.
