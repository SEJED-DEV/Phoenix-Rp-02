import Link from "next/link";

import { signOut } from "@/app/login/actions";
import { userHasPermission } from "@/lib/auth/permissions";
import { getAuthenticatedUser } from "@/lib/auth/user";

type AppPageProps = {
  searchParams: Promise<{ error?: string; bootstrap?: string }>;
};

const errorMessages: Record<string, string> = {
  "roles-manage-required": "You do not have permission to manage roles.",
};

export default async function AppPage({ searchParams }: AppPageProps) {
  await getAuthenticatedUser();

  const [canManageRoles, params] = await Promise.all([
    userHasPermission("roles.manage"),
    searchParams,
  ]);

  const notice = params.bootstrap === "complete"
    ? "Owner access is active."
    : params.error
      ? errorMessages[params.error]
      : undefined;

  return (
    <main className="min-h-screen bg-stone-100 px-6 py-12 text-stone-950 sm:py-20">
      <div className="mx-auto flex min-h-[70vh] max-w-5xl flex-col justify-between rounded-3xl border border-stone-200 bg-white p-8 shadow-sm sm:p-12">
        <header className="flex items-center justify-between gap-4">
          <p className="text-sm font-semibold tracking-[0.2em] text-stone-600 uppercase">
            Phoenix RP 02
          </p>
          <form action={signOut}>
            <button className="rounded-xl border border-stone-300 px-3 py-2 text-sm font-medium transition hover:border-stone-950" type="submit">
              Sign out
            </button>
          </form>
        </header>
        <section className="max-w-2xl">
          <p className="text-sm font-medium text-stone-500">Signed in</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Your access is ready.
          </h1>
          {notice ? (
            <p className="mt-5 rounded-xl bg-stone-100 px-4 py-3 text-sm text-stone-700" role="status">
              {notice}
            </p>
          ) : null}
          <p className="mt-5 text-lg leading-8 text-stone-600">
            Your account is connected. Role-aware areas appear here as they are built.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {canManageRoles ? (
              <Link
                className="rounded-xl bg-stone-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
                href="/admin"
              >
                Manage roles
              </Link>
            ) : null}
            <Link
              className="rounded-xl border border-stone-300 px-4 py-3 text-sm font-medium transition hover:border-stone-950"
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
