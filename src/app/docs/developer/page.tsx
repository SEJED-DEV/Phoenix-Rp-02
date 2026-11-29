import Link from "next/link";

import { DocShell } from "@/components/DocShell";

const topics = [
  {
    title: "Runtime and stack",
    body: "Phoenix targets Node.js 26 LTS, Next.js App Router, TypeScript, React, Tailwind CSS, and npm. Backend services are self-hosted Supabase: PostgreSQL, Auth, Storage, and Realtime. The public edge is a Cloudflare Tunnel, so the origin does not open inbound ports.",
  },
  {
    title: "Repository layout",
    body: "Application code lives in src/app and src/lib. Database migrations live in supabase/migrations. Phase records and design decisions live in docs/phase-0 and docs/phase-1. Root README.md, CONTRIBUTING.md, and CHANGELOG.md are also rendered at /readme, /contributing, and /changelog.",
  },
  {
    title: "Local setup",
    body: "Use nvm use, npm install, supabase start, and supabase db reset --local --no-seed --yes. Run npm run check and npm run build before proposing changes. Local Supabase secrets are development-only and must never be reused in production or committed.",
  },
  {
    title: "Authorization boundary",
    body: "Roles, permissions, and role grants are database tables. The current_user_has_permission function is the server-side check used by pages and actions. Client roles can read allowed metadata under RLS, but mutations run through security-definer functions that check permissions again. UI gating is never the only control.",
  },
  {
    title: "Role management",
    body: "Owners use /admin to create and edit custom roles, choose from the fixed permission catalog, assign roles, disable or re-enable assignments, and remove assignments. Owner promotion is bootstrap-only. Owner permissions, role keys, and system-role deletion are protected in the database.",
  },
  {
    title: "Audit events",
    body: "Role mutations write audit_events atomically with the change. Audit rows expire after 90 days through delete_expired_audit_events, which is granted to service_role only. A scheduler for that cleanup is a later deployment slice.",
  },
  {
    title: "Secrets and deployment",
    body: "The service-role key stays server-side and is never prefixed with NEXT_PUBLIC_. The installer prompts for operator secrets and generates a one-time bootstrap code. The client owns the host and the Cloudflare Tunnel credential; Phoenix source and official artifacts are public under GNU AGPL-3.0.",
  },
];

export default function DeveloperDocsPage() {
  return (
    <DocShell
      eyebrow="Developer documentation"
      title="Build with the grain."
      description="The architecture is intentionally boring at the edges: public source, server-side authorization, explicit migrations, and no secret hidden in custom syntax."
    >
      <section className="grid gap-4 sm:grid-cols-2">
        {topics.map((topic) => (
          <article className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm" key={topic.title}>
            <h2 className="text-xl font-semibold tracking-tight">{topic.title}</h2>
            <p className="mt-3 text-sm leading-7 text-stone-600">{topic.body}</p>
          </article>
        ))}
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight">Verification commands</h2>
        <pre className="mt-4 overflow-x-auto rounded-2xl bg-stone-950 p-4 text-sm leading-6 text-stone-100">{`nvm use
npm install
npm run check
npm run build
supabase start
supabase db reset --local --no-seed --yes
supabase db advisors --local --type all --level info --fail-on error`}</pre>
        <p className="mt-4 text-sm leading-7 text-stone-600">
          Advisor notices on a fresh local database are INFO-only unused-index messages for intentional indexes. No warnings or errors are expected.
        </p>
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight">Source documents</h2>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/contributing">
            Contributing
          </Link>
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/readme">
            README
          </Link>
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/changelog">
            Changelog
          </Link>
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/docs/user">
            User docs
          </Link>
        </div>
      </section>
    </DocShell>
  );
}
