type Health = {
  status: string;
  database: string;
};

async function getHealth(): Promise<Health | { status: string; database: string }> {
  try {
    const res = await fetch(
      `${process.env.API_ORIGIN ?? "http://localhost:4000"}/api/health`,
      { cache: "no-store" },
    );
    return (await res.json()) as Health;
  } catch {
    return { status: "unreachable", database: "API server is not running" };
  }
}

export default async function Home() {
  const health = await getHealth();
  const ok = health.status === "ok";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 p-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Chat With Your Documents
        </h1>
        <p className="mt-2 text-zinc-600">
          Upload your documents and ask questions in plain language. Answers
          always show where they came from.
        </p>
      </header>

      <section className="rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          System status
        </h2>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-zinc-500">API</dt>
          <dd className={ok ? "text-green-700" : "text-amber-700"}>
            {health.status}
          </dd>
          <dt className="text-zinc-500">Database</dt>
          <dd className="text-zinc-800">{health.database}</dd>
        </dl>
      </section>
    </main>
  );
}
