# Порції — food portion tracker

A mobile-first PWA for two profiles (Мій / Донька). Every category А–Ж is one shared portion, and the
products inside it are interchangeable: eating 30 g of a 60 g product uses 50% of the category, so
every alternative has 50% left.

Angular 22, TypeScript, signals, plain CSS. No backend, accounts, analytics or external requests.

## What it does

- **Раціон:** 38 products in eight categories. The number after the slash is what is still possible
  for that product today; it shrinks, with its calories and protein, as alternatives are eaten.
  A finished category shows only the chosen products.
- **Головна, Вправи, Кроки, Заміри** (adult profile only): daily overview, workouts per week, steps,
  weight and girths. Every goal can be changed or cleared.
- **Донька:** the food diary only, with no calories, goals, weight or measurements.

## Food data

Edit one file: **`src/app/data/food-data.ts`**. The rules are at the top and `npm test` checks them.

- Never change the `id` of a product that has been used, because saved days refer to it.
- Portion sizes are not stored with each day. If you correct a size, percentages on past days are
  recalculated; the logged grams do not change.
- If you remove a product, its old entries stay saved but are not counted. The app says so.

## Run locally

Requires Node.js 24 LTS (or 22.22.3 and newer 22.x) from <https://nodejs.org>.

```bash
npm install
npm start          # http://localhost:4200, reloads on every change
npm test           # unit tests
npm run build      # production files in dist/food-portions/browser
```

`npm start` has no offline support. To try the offline version on a computer:

```bash
npm run build
npx http-server dist/food-portions/browser -p 8080 -c-1
```

## Publish on GitHub Pages (free HTTPS)

**1. Create the repository.** Sign in at <https://github.com>, choose **New repository**, name it for
example `food-portions`, select **Public** (free Pages needs a public repository) and create it
without a README. The repository contains code and the food list, never your daily records.

**2. Turn on Pages first.** In the repository open **Settings → Pages** and set
**Build and deployment → Source** to **GitHub Actions**.

**3. Upload the project.** In the project folder, with [Git](https://git-scm.com) installed:

```bash
git init -b main
git add .
git commit -m "First version"
git remote add origin https://github.com/YOUR-NAME/food-portions.git
git push -u origin main
```

Prefer no command line? [GitHub Desktop](https://desktop.github.com) can add and publish the same
folder. Do not drag files into the GitHub website: the hidden `.github` folder is easily missed.

**4. Wait for the build.** The **Actions** tab shows "Deploy to GitHub Pages". When it is green, the
address is `https://YOUR-NAME.github.io/food-portions/`. If the first run failed because Pages was
not on yet, turn it on and choose **Re-run all jobs**.

The base href is taken from the repository name automatically, so any name works.

### Publish an update

```bash
git add .
git commit -m "Update food data"
git push
```

Tests run first; if one fails, the published version stays as it was. Phones download the new version
the next time the app opens and show an "Оновити" button.

### Another static host

Run `npm run build` and upload `dist/food-portions/browser`. For a subfolder use
`npm run build -- --base-href /subfolder/`. HTTPS is required for installing and offline use.

## Install on a phone

- **iPhone:** open the address in Safari → Share → **Add to Home Screen**.
- **Android:** open it in Chrome → menu → **Install app** / **Add to Home screen**.

Install before you start logging. On iPhone the installed app and Safari keep separate data, and
Safari can delete data of sites that are not installed and have not been opened for a week.

Open the app once online; after that it works offline.

## Your data

Records are in this browser's local storage, one entry per profile and date. **Nothing is synchronised
between devices**: a second phone starts empty. To move or back up data, use Меню → **Експортувати
дані**, then **Імпортувати дані** on the other phone. Import replaces the days contained in the file
(both profiles) and leaves other days alone. Deleting the app or browser data deletes the records.

## Structure

```
src/app/
  core/       portion rules, exact fractions, dates, types (no Angular, no browser access)
  data/       food-data.ts, the only place with food values
  storage/    local storage, validation, export/import format
  state/      DiaryStore: profile, date, records, summary (signals)
  platform/   what depends on the host: browser or Telegram
  ui/         header, summary, category, product row, menu
```

A category counts as finished when less than 1% is left. Shares are added as exact integer fractions and grams are kept to 0.1 g, so ⅓ + ⅓ + ⅓ is exactly one
portion and the limit cannot be passed through rounding.

## Telegram Mini App

The same published site is also the Mini App. When Telegram opens it, the app loads Telegram's
script, opens at full height and matches Telegram's header to its own colours. The ordinary website
does not load anything from Telegram.

**Connect it to a bot** (once, in [@BotFather](https://t.me/BotFather)):

1. Send `/newbot`, then a name (for example `Порції`) and a username that ends in `bot`.
   BotFather replies with a token. This app does not need it; never share it or put it in this project.
2. `/mybots` → choose the bot → **Bot Settings** → **Configure Mini App** → **Enable Mini App**, and
   send `https://YOUR-NAME.github.io/food-portions/`.
3. Optional: **Bot Settings** → **Menu Button**, with the same address and a label such as `Відкрити`.

Updates pushed to GitHub reach the Mini App automatically.

**Good to know**

- Records stay on the device. Telegram and the browser keep separate data, and so do two phones.
- In Telegram, export copies the data to the clipboard instead of saving a file. Import accepts
  pasted text or a file. Keep the copy in a notes app: Telegram splits long messages.
- Offline use is only promised for the installed website; Telegram on iPhone needs a connection.
- The app does not read the Telegram user's identity.

All Telegram code is in `src/app/platform/telegram/`. To sync a user's own devices later, replace
`KEY_VALUE_STORAGE` with Telegram CloudStorage. Records would then be stored on Telegram's servers.
