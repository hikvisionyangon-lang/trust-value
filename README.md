# Trust &amp; Value

Online shop for **phone covers, accessories, PC accessories, earphones and more**. Built with Next.js.

## Database setup

For local development with Neon, create a Neon project and copy its pooled PostgreSQL connection string. Put it in `.env` as `DATABASE_URL` (keep `sslmode=require` in the URL), then initialize the tables and run the app:

```bash
npm install
npm run db:setup
npm run dev
```

Uploads are stored in the database so product images, profile photos, and chat attachments persist on serverless deployments. The upload migration is included in `database/schema.sql`; run `npm run db:setup` with `DATABASE_URL` set to the exact Neon branch used by the deployment, or run `database/migrations/20261226_file_uploads.sql` in that branch's SQL Editor. Uploads are limited to 4 MB to fit within the deployment request limit.

The connection string in `.env` is private. Do not commit or paste it into chat. `DATABASE_URL` currently points to local PostgreSQL; replace it with your Neon URL before running `db:setup` against Neon.

## Run with Docker

Docker Compose starts the Next.js app and PostgreSQL database with local-only development credentials. Start it directly with:

```bash
docker compose up --build
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). For custom credentials, copy `env.docker.example` to `.env.docker`, edit `AUTH_SECRET` and `POSTGRES_PASSWORD`, then use `docker compose --env-file .env.docker up --build`. Do not use the built-in local credentials for a public deployment. PostgreSQL data and uploaded chat/product files are stored in Docker volumes and persist when the services stop. Stop the services with:

```bash
docker compose down
```

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Admin access

Create an account from `/register`, then promote it in PostgreSQL:

```sql
UPDATE users SET role = 'admin', username = 'admin' WHERE email = 'staff@example.com';
```

Admins sign in through the same `/login` page as other users, with their email address or username. Their account role takes them to `/admin/dashboard`. The admin area includes separate `/admin/products` and `/admin/member` pages for product management and member moderation. Each product can be assigned to the Hot, Latest, or Trending home collection, and prices are entered in MMK.

Product images can be uploaded from the admin editor. Local uploads are stored under `data/uploads`; image URLs can also be used.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

### Vercel + Neon Database Setup (Required)

1. **Create a Neon project** at https://console.neon.tech
2. **Copy the pooled PostgreSQL connection string** (keep `sslmode=require` in the URL)
3. **Add it to Vercel**:
   - Open your Vercel project → **Settings → Environment Variables**
   - Add `DATABASE_URL` = your Neon pooled connection string
   - Add `AUTH_SECRET` = a long random string (e.g., `openssl rand -base64 32`)
   - Scope: **Production, Preview, Development** (or at least Production)
   - **Redeploy** after adding variables
4. **Run database setup against the Neon branch**:
   - Locally: `cp .env.example .env`, edit `.env` with the same Neon URL, then `npm run db:setup`
   - Or: use Neon's **SQL Editor** in the console to run `database/schema.sql`
5. **Verify connection**: hit `https://your-app.vercel.app/api/health` — it should return `{"ok":true,"database":"connected"}`

**Common mistakes to avoid:**
- ❌ Using the **unpooled** connection string (use the **pooled** one — it has `-pooler` in the host or port 5432)
- ❌ Forgetting `sslmode=require` in the URL — Neon requires TLS
- ❌ Leaving `DATABASE_URL` set to `localhost` — it works locally but never on Vercel
- ❌ Not redeploying after adding environment variables
