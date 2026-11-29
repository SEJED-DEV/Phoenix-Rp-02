import Link from "next/link";

import { DocShell } from "@/components/DocShell";

const choices = [
  {
    href: "/docs/user",
    title: "I use Phoenix",
    label: "Community member",
    description:
      "Signing in with Discord, what your role means, and where to go when something looks strange.",
    action: "Open user docs",
  },
  {
    href: "/docs/developer",
    title: "I build Phoenix",
    label: "Developer",
    description:
      "Local setup, architecture, database rules, server actions, checks, and contribution basics.",
    action: "Open developer docs",
  },
  {
    href: "/docs/funny",
    title: "I am here for the chaos",
    label: "Honestly, just vibes",
    description:
      "The unofficial, extremely serious guide to snacks, roles, and not feeding the database after midnight.",
    action: "Proceed with silliness",
  },
];

export default function DocsPage() {
  return (
    <DocShell
      eyebrow="Documentation"
      title="Pick your path, traveller."
      description="One public documentation area, three doors. Choose the one that matches your current level of curiosity."
    >
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {choices.map((choice) => (
          <Link
            className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-stone-950"
            href={choice.href}
            key={choice.href}
          >
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">
                {choice.label}
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight">{choice.title}</h2>
              <p className="mt-3 text-sm leading-6 text-stone-600">{choice.description}</p>
            </div>
            <p className="mt-6 text-sm font-semibold">{choice.action} →</p>
          </Link>
        ))}
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight">All public source documents</h2>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          These pages render the same Markdown files kept in the public repository. They are read-only here.
        </p>
        <div className="mt-5 flex flex-wrap gap-3 text-sm">
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/readme">
            README
          </Link>
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/contributing">
            Contributing
          </Link>
          <Link className="rounded-xl border border-stone-300 px-3 py-2 transition hover:border-stone-950" href="/changelog">
            Changelog
          </Link>
        </div>
      </section>
    </DocShell>
  );
}
