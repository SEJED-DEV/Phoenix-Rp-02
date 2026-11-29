import Link from "next/link";

import { signInWithDiscord } from "@/app/login/actions";

type LoginPageProps = { searchParams: Promise<{ error?: string }> };

const errorMessages: Record<string, string> = {
  "discord-sign-in-failed": "We could not start Discord sign-in. Please try again.",
  "bootstrap-unavailable": "Owner bootstrap is not available on this installation.",
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const error = params.error ? errorMessages[params.error] : undefined;

  return (
    <main className="min-h-screen bg-stone-100 px-6 py-12 text-stone-950 sm:py-20">
      <div className="mx-auto grid w-full max-w-4xl gap-8 lg:grid-cols-[1fr_1.1fr]">
        <section className="flex flex-col justify-between rounded-3xl bg-stone-950 p-8 text-stone-100 sm:p-10">
          <div>
            <Link className="text-sm font-semibold tracking-[0.2em] uppercase" href="/">
              Phoenix RP 02
            </Link>
            <h1 className="mt-16 text-4xl font-semibold tracking-tight">
              Enter the community.
            </h1>
            <p className="mt-5 max-w-sm text-base leading-7 text-stone-300">
              Continue with Discord to access the areas your role allows.
            </p>
          </div>
          <p className="mt-16 text-sm text-stone-400">
            Account access is managed through Discord.
          </p>
        </section>
        <section className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm sm:p-10">
          <p className="text-sm font-semibold tracking-[0.18em] text-stone-500 uppercase">
            Account access
          </p>
          <form className="mt-8 space-y-5" action={signInWithDiscord}>
            {error ? (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {error}
              </p>
            ) : null}
            <button className="w-full rounded-xl bg-[#5865f2] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#4752c4]" type="submit">
              Continue with Discord
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
