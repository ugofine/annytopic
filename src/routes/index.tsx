import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Sparkles, Search, Loader2, BarChart3, MessageSquare, Zap, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { analyzeCompany } from "@/lib/analyze.functions";
import { InsightsReport } from "@/components/InsightsReport";

export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => ({
    meta: [
      { title: "Insightly — AI Customer Insight Analyzer for Trustpilot" },
      {
        name: "description",
        content:
          "Instantly analyze any company's Trustpilot reviews with AI. Discover sentiment, themes, praises, complaints, and actionable recommendations in seconds.",
      },
      { property: "og:title", content: "Insightly — AI Customer Insight Analyzer" },
      {
        property: "og:description",
        content: "Turn Trustpilot reviews into actionable customer insights with AI.",
      },
    ],
  }),
});

const EXAMPLES = ["amazon.com", "airbnb.com", "klarna.com", "trustpilot.com"];

function HomePage() {
  const [query, setQuery] = useState("");
  const [pastedReviews, setPastedReviews] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const analyze = useServerFn(analyzeCompany);

  const mutation = useMutation({
    mutationFn: (vars: { q: string; pasted?: string }) =>
      analyze({ data: { query: vars.q, pastedReviews: vars.pasted } }),
    onError: (e: Error) => {
      toast.error(e.message ?? "Something went wrong");
      if (/blocks automated|Couldn't load/i.test(e.message ?? "")) setShowPaste(true);
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 2) {
      toast.error("Enter a company domain like amazon.com");
      return;
    }
    mutation.mutate({ q, pasted: pastedReviews.trim() || undefined });
  };

  const runExample = (q: string) => {
    setQuery(q);
    mutation.mutate({ q });
  };

  return (
    <div className="min-h-screen bg-background">
      <Toaster richColors position="top-center" />

      {/* Nav */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-hero">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold tracking-tight text-foreground">Insightly</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              toast.success("Link copied — share away!");
            }}
          >
            <Share2 className="mr-1.5 h-4 w-4" /> Share
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-soft" />
        <div className="relative mx-auto max-w-4xl px-4 pb-12 pt-16 text-center sm:px-6 sm:pt-24">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
            <Zap className="h-3 w-3 text-primary" /> Powered by AI · Free to use
          </div>
          <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
            Understand what customers really think
            <span className="block bg-gradient-hero bg-clip-text text-transparent">
              about any company.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg">
            Paste a Trustpilot company URL or domain. Our AI analyzes real customer reviews and gives
            you sentiment, themes, top praises, complaints, and recommendations — in seconds.
          </p>

          <form onSubmit={submit} className="mx-auto mt-8 max-w-2xl">
            <Card className="flex flex-col gap-2 p-2 shadow-elegant sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. amazon.com or trustpilot.com/review/airbnb.com"
                  className="h-12 border-0 bg-transparent pl-10 text-base focus-visible:ring-0"
                  disabled={mutation.isPending}
                />
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={mutation.isPending}
                className="h-12 bg-gradient-hero text-primary-foreground hover:opacity-95"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing…
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" /> Analyze reviews
                  </>
                )}
              </Button>
            </Card>
            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={() => setShowPaste((v) => !v)}
                className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
              >
                {showPaste ? "Hide paste-reviews fallback" : "Trustpilot blocking you? Paste reviews instead"}
              </button>
            </div>
            {showPaste && (
              <Card className="mt-3 p-3 shadow-card">
                <textarea
                  value={pastedReviews}
                  onChange={(e) => setPastedReviews(e.target.value)}
                  placeholder="Paste customer reviews here, one per paragraph (separate with blank lines). Include star rating like '5/5' if available."
                  className="min-h-[140px] w-full resize-y rounded-md border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={mutation.isPending}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Trustpilot blocks automated requests from servers. Pasting reviews lets the AI still analyze them.
                </p>
              </Card>
            )}
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
            <span>Try:</span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => runExample(ex)}
                disabled={mutation.isPending}
                className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Results / Features */}
      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        {mutation.isPending && (
          <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-border bg-card py-16 shadow-card">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-sm font-medium text-foreground">
              Fetching reviews and running AI analysis…
            </p>
            <p className="mt-1 text-xs text-muted-foreground">This usually takes 10–20 seconds</p>
          </div>
        )}

        {mutation.isSuccess && mutation.data && (
          <div className="mt-8">
            <InsightsReport result={mutation.data} />
          </div>
        )}

        {!mutation.isPending && !mutation.isSuccess && (
          <section className="mt-16 grid gap-6 sm:grid-cols-3">
            {[
              {
                icon: MessageSquare,
                title: "Real reviews",
                desc: "Pulls live customer reviews from Trustpilot — no fake data, no fluff.",
              },
              {
                icon: BarChart3,
                title: "Deep insights",
                desc: "Sentiment, recurring themes, customer emotions, and notable quotes.",
              },
              {
                icon: Zap,
                title: "Actionable",
                desc: "Get clear recommendations on what to fix and what to double down on.",
              },
            ].map((f, i) => (
              <Card key={i} className="p-6 shadow-card transition-shadow hover:shadow-elegant">
                <div className="mb-3 inline-flex rounded-lg bg-accent p-2.5 text-primary">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
              </Card>
            ))}
          </section>
        )}
      </main>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        Built with AI · Reviews sourced from public Trustpilot pages
      </footer>
    </div>
  );
}
