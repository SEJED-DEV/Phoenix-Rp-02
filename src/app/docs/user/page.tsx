import Link from "next/link";

import { DocShell } from "@/components/DocShell";

const sections = [
  {
    title: "Signing in",
    body: "Use the Sign in button on the home page. Phoenix uses Discord OAuth for all accounts. There is no password to create or remember here. Any Discord account can sign in; the installer decides who becomes the first owner.",
  },
  {
    title: "Your default access",
    body: "New accounts receive the standard user role automatically. That role is enough to sign in and see your account area. Staff roles are assigned by the owner or an administrator and can be active, disabled, or removed.",
  },
  {
    title: "Where permissions come from",
    body: "Permissions are grouped into roles. A disabled assignment stays on record but grants nothing until it is enabled again. A removed assignment is gone and must be assigned again if needed. The owner role is managed only by the one-time bootstrap process.",
  },
  {
    title: "What you should not share",
    body: "Never share installer codes, service-role keys, tunnel credentials, or any value the installer asks you to type into a secret prompt. Staff do not need these values to use Phoenix.",
  },
  {
    title: "Something looks wrong",
    body: "If a page is missing or an action is unavailable, check whether you are signed in with the Discord account that has the right role. If you still need help, contact the installation owner. Public documentation does not require an account.",
  },
];

export default function UserDocsPage() {
  return (
    <DocShell
      eyebrow="User documentation"
      title="Welcome to Phoenix."
      description="The short version for community members: sign in with Discord, use the access your roles provide, and leave secrets to the operator."
    >
      <section className="grid gap-4 sm:grid-cols-2">
        {sections.map((section) => (
          <article className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm" key={section.title}>
            <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
            <p className="mt-3 text-sm leading-7 text-stone-600">{section.body}</p>
          </article>
        ))}
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight">Keep reading</h2>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/docs/developer">
            Developer docs
          </Link>
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/readme">
            README
          </Link>
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/changelog">
            What changed
          </Link>
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/docs/funny">
            The silly page
          </Link>
        </div>
      </section>
    </DocShell>
  );
}
