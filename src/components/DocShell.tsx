import Link from "next/link";
import type { ReactNode } from "react";

const docLinks = [
  { href: "/docs/user", label: "User docs" },
  { href: "/docs/developer", label: "Developer docs" },
  { href: "/readme", label: "README" },
  { href: "/contributing", label: "Contributing" },
  { href: "/changelog", label: "Changelog" },
];

export function DocShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-stone-100 px-6 py-12 text-stone-950 sm:py-20">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              className="text-sm font-semibold tracking-[0.2em] text-stone-600 uppercase"
              href="/"
            >
              Phoenix RP 02
            </Link>
            <nav className="flex flex-wrap gap-4 text-sm text-stone-600">
              {docLinks.map((link) => (
                <Link className="underline decoration-stone-300 underline-offset-4" href={link.href} key={link.href}>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <p className="mt-10 text-sm font-semibold tracking-[0.18em] text-stone-500 uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          {description ? (
            <p className="mt-4 max-w-2xl text-lg leading-8 text-stone-600">{description}</p>
          ) : null}
          <p className="mt-4 text-xs text-stone-400">Public and read-only. No sign-in required.</p>
        </header>
        {children}
        <footer className="border-t border-stone-200 pt-5 text-sm text-stone-500">
          Phoenix RP 02 · Documentation
        </footer>
      </div>
    </main>
  );
}
