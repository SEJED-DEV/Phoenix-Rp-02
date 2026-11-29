import Link from "next/link";

import { DocShell } from "@/components/DocShell";

const checklist = [
  "Sign in with Discord. Yes, with the account you actually use. The alt account is not a security strategy.",
  "Read at least one real doc. You are already here, so the internet may briefly make sense.",
  "Do not feed the production database after midnight. It is not a pet. It does not have a mouth.",
  "If a role stops working, check whether it was disabled or removed. Phoenix remembers the difference; we appreciate that about it.",
  "Never paste a bootstrap code into chat. It is a one-time key, not a party trick.",
  "Snacks are not a permission scope yet. The developer docs have been notified and are taking this seriously.",
];

export default function FunnyDocsPage() {
  return (
    <DocShell
      eyebrow="Questionable documentation"
      title="You chose chaos. Respect."
      description="This page is the official unofficial guide to Phoenix. It contains no secret syntax, no hidden permissions, and only a normal amount of nonsense."
    >
      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold tracking-[0.16em] text-stone-500 uppercase">
          The snack-based onboarding checklist
        </p>
        <ol className="mt-5 space-y-3 text-sm leading-7 text-stone-700">
          {checklist.map((item, index) => (
            <li className="flex gap-3" key={item}>
              <span className="font-semibold text-stone-400">{String(index + 1).padStart(2, "0")}</span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight text-amber-950">
          Technical clarification, because someone has to say it
        </h2>
        <p className="mt-3 text-sm leading-7 text-amber-900">
          This page is joking. The real rules are simple: public source, server-side checks, no credentials in chat, and no clever custom syntax pretending to be security. For the non-joke version, read the developer docs.
        </p>
        <div className="mt-5 flex flex-wrap gap-3 text-sm">
          <Link className="rounded-xl border border-amber-300 px-3 py-2 text-amber-950 transition hover:border-amber-500" href="/docs/developer">
            Real developer docs
          </Link>
          <Link className="rounded-xl border border-amber-300 px-3 py-2 text-amber-950 transition hover:border-amber-500" href="/docs">
            Back to choices
          </Link>
        </div>
      </section>
    </DocShell>
  );
}
