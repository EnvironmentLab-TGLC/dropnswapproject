# Drop & Swap Ghana

Drop clothes, earn points, shop what local makers remake. A pilot by the Environment & Sustainable Development Lab, The GracedLife Leadership Centre (TGLC).

- **Front end:** plain HTML, CSS and JavaScript modules. There is no framework and no build step on Vercel.
- **Data, sign-up and photos:** Supabase (Postgres with row level security, Auth and Storage).
- **Hosting:** Vercel. It serves the static site, plus one serverless function (`api/ai.js`) for the AI helpers.

Until `assets/js/config.js` has Supabase keys, the site runs in **demo mode**. Demo mode uses sample data stored only in the visitor's browser, and a "View as" menu lets you try each role: member, maker, hub lead and admin.

## Folder map

| Path | What it is |
|---|---|
| `*.html` | The built pages. Do not edit these by hand. |
| `src/pages/*.html` | Page content. Edit these, then run `python3 build.py`. |
| `src/partials/` | The shared head, header and footer. |
| `assets/css/site.css` | All styles and design tokens. |
| `assets/js/core.js` | Data access (Supabase or demo), the header, and helpers. |
| `assets/js/pages/*.js` | One script per page. |
| `assets/js/ghana-map.js` | The Ghana outline for the hubs map (Natural Earth, public domain). |
| `assets/img/` | Illustrations in WebP format: AI-generated, and labelled as illustrations on the site. |
| `api/ai.js` | The photo check and listing writer, which call Claude. |
| `supabase/migrations/` | The whole database: tables, security rules, points functions and storage. |

## Launch in five steps (about 30 minutes)

### 1. Supabase (database and sign-up)
1. Create a free account at supabase.com, then create a **New project**. Choose the region closest to Ghana (for example West EU, Ireland) and save the database password somewhere safe.
2. Open **SQL editor**, then **New query**. Paste each file in `supabase/migrations/`, oldest first, and press **Run** after each.
3. Open **Authentication > URL configuration**. Set the **Site URL** to your Vercel address, for example `https://dropandswap.vercel.app`, and add the same address under **Redirect URLs**.
4. Open **Project settings > API**. Copy the **Project URL** and the **anon public** key into `assets/js/config.js`.

### 2. GitHub
Create a repository called `drop-and-swap-ghana` and upload this whole folder.

### 3. Vercel
1. Sign in to vercel.com with GitHub, choose **Add New > Project**, and import the repository.
2. Leave the framework preset as **Other**. No build command is needed.
3. Under **Environment Variables**, add:
   - `SUPABASE_URL`: the same Project URL
   - `SUPABASE_ANON_KEY`: the same anon key
   - `ANTHROPIC_API_KEY`: from console.anthropic.com. This is optional; without it the AI helpers show "not switched on yet".
   - `AI_MODEL`: optional. The default is `claude-haiku-5-5`.
4. Press **Deploy**. To use your own web address, add it under **Settings > Domains**.

### 4. Make the first admin
Sign up on the live site, then run this in the Supabase SQL editor, using your email:
```sql
update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
```
From then on, admins give other people roles in **Staff > People**, using the member code on each person's card.

### 5. Before you announce it
- Add the first hubs in **Staff > Hubs**, after the four checks. Director and lead stay "To be appointed" until named.
- Add rewards in **Staff > Rewards**, but only those a sponsor has agreed to fund.
- Put the Lab's WhatsApp number in `assets/js/config.js` (`LAB_WHATSAPP`).
- Have the privacy notice and terms reviewed, and register with the Data Protection Commission (Act 843).
- Replace the AI illustrations with real photos, taken with permission, as hubs open.
- Plans: Vercel's free Hobby plan is for non-commercial use, so move to Vercel Pro before the marketplace charges commission. Free Supabase projects pause after a week with no activity, so move to Supabase Pro at public launch.

## How points work (all enforced in the database)
- **Earning:** only hub leads and admins can add points, using a member's code. They cannot add points to themselves. Completed marketplace orders add points to both the maker and the buyer automatically.
- **Spending:** points become marketplace credit (20 points = GHS 1 by default, at most half of an order) or rewards from the catalogue.
- **Cash via MoMo:** this stays switched off until an admin turns it on in Settings. There are monthly caps.
- **Balances:** every balance is the sum of the points ledger, and no one can edit the ledger directly.
- **Settlement:** each maker's commission (10% by default) minus the points credit the Lab owes them appears under **Staff > Settlements**.

## Editing
Change any page in `src/pages/`, run `python3 build.py`, then commit. Vercel redeploys automatically.

## Automation: Claude → GitHub → Vercel and Supabase
- **Site:** every push to `main` on GitHub deploys to Vercel automatically.
- **Database:** connect the Supabase GitHub integration (Supabase dashboard > Project settings > Integrations > GitHub). Choose this repository, set the Supabase directory to `supabase`, the production branch to `main`, and switch on deploy to production. From then on, every new file in `supabase/migrations/` is applied to the live database when it reaches `main`.
- **Sample data:** `supabase/sample/sample_data.sql` adds fictional hubs, makers, products, orders, points and rewards to demonstrate the platform. Run it by hand in the SQL editor. `remove_sample_data.sql` deletes all of it before launch. It is never run automatically.
