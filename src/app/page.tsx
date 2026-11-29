import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-stone-100 px-6 py-16 text-stone-950">
      <div className="mx-auto flex min-h-[70vh] max-w-5xl flex-col justify-between gap-16 rounded-3xl border border-stone-200 bg-white p-8 shadow-sm sm:p-12">
        <header className="flex items-center justify-between gap-6">
          <p className="text-sm font-semibold tracking-[0.2em] text-stone-600 uppercase">
            Phoenix RP 02
          </p>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
            Foundation
          </span>
        </header>
        <section className="max-w-2xl space-y-6">
          <p className="text-sm font-medium text-stone-500">Community platform</p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
            Your community starts here.
          </h1>
          <p className="max-w-xl text-lg leading-8 text-stone-600">
            The project foundation is in place. Accounts and roles are the first
            feature area; community pages and permissions will follow in planned
            phases.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              className="inline-flex rounded-xl bg-stone-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
              href="/login"
            >
              Sign in
            </Link>
            <Link
              className="inline-flex rounded-xl border border-stone-300 px-4 py-3 text-sm font-medium transition hover:border-stone-950"
              href="/docs"
            >
              Read the docs
            </Link>
          </div>
        </section>
        <footer className="border-t border-stone-200 pt-5 text-sm text-stone-500">
          Phoenix RP 02
        </footer>
      </div>
    </main>
  );
}
