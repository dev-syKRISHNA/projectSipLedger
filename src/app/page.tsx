import { COMPLIANCE_DISCLAIMER } from "@/lib/taxonomy";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-between px-6 py-16">
      <section className="space-y-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
          Members-Only State Reference
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-stone-50 sm:text-5xl">
          SipLedger
        </h1>
        <p className="max-w-2xl text-lg text-stone-300">
          Instant official state liquor MRP comparisons, grounded Curator &amp;
          Member tasting notes, and practical cocktail &amp; mocktail recipes.
        </p>
      </section>

      <footer className="border-t border-stone-800 pt-6 text-xs text-stone-400">
        {COMPLIANCE_DISCLAIMER}
      </footer>
    </main>
  );
}
