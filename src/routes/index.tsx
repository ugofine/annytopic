import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Sparkles, Search, Loader2, GraduationCap, BookOpen, Brain, Share2, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { explainTopic, type ExplainResult } from "@/lib/explain.functions";

export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => ({
    meta: [
      { title: "Explainly — Any topic, explained at 3 levels by AI" },
      {
        name: "description",
        content:
          "Enter any topic and get it explained at beginner, intermediate, and expert levels — with vivid analogies and real-world examples.",
      },
      { property: "og:title", content: "Explainly — 3 levels of any topic" },
      {
        property: "og:description",
        content: "Beginner, intermediate, expert — analogies and examples for anything you're curious about.",
      },
    ],
  }),
});

const EXAMPLES = ["Quantum entanglement", "How GPT works", "Compound interest", "Kubernetes", "DNA replication"];
const LEVELS = [
  { key: "beginner" as const, label: "Beginner", desc: "Curious 12-year-old", icon: BookOpen, accent: "from-sky-500 to-blue-500" },
  { key: "intermediate" as const, label: "Intermediate", desc: "Interested adult", icon: GraduationCap, accent: "from-violet-500 to-fuchsia-500" },
  { key: "expert" as const, label: "Expert", desc: "Domain practitioner", icon: Brain, accent: "from-amber-500 to-orange-600" },
];

function HomePage() {
  const [topic, setTopic] = useState("");
  const explain = useServerFn(explainTopic);

  const mutation = useMutation({
    mutationFn: (t: string) => explain({ data: { topic: t } }),
    onError: (e: Error) => toast.error(e.message ?? "Something went wrong"),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = topic.trim();
    if (t.length < 2) {
      toast.error("Enter a topic to explain");
      return;
    }
    mutation.mutate(t);
  };

  const runExample = (t: string) => {
    setTopic(t);
    mutation.mutate(t);
  };

  return (
    <div className="min-h-screen bg-background">
      <Toaster richColors position="top-center" />

      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-hero">
              <Lightbulb className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold tracking-tight text-foreground">Explainly</span>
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

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-soft" />
        <div className="relative mx-auto max-w-4xl px-4 pb-12 pt-16 text-center sm:px-6 sm:pt-24">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
            <Sparkles className="h-3 w-3 text-primary" /> AI-powered · Free to try
          </div>
          <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
            Any topic.{" "}
            <span className="bg-gradient-hero bg-clip-text text-transparent">Three levels.</span>
            <span className="block">One click.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg">
            Type anything you're curious about. Get a beginner, intermediate, and expert explanation — each
            with a vivid analogy and real-world example.
          </p>

          <form onSubmit={submit} className="mx-auto mt-8 max-w-2xl">
            <Card className="flex flex-col gap-2 p-2 shadow-elegant sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. black holes, REST APIs, the bond market…"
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
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Explaining…
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" /> Explain it
                  </>
                )}
              </Button>
            </Card>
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

      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        {mutation.isPending && (
          <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-border bg-card py-16 shadow-card">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-sm font-medium text-foreground">
              Generating three explanations…
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Usually 8–15 seconds</p>
          </div>
        )}

        {mutation.isSuccess && mutation.data && <Result data={mutation.data} />}
      </main>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        Built with AI · Share-friendly · Made with Lovable
      </footer>
    </div>
  );
}

function Result({ data }: { data: ExplainResult }) {
  return (
    <div className="mt-8 space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Topic</p>
        <h2 className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">{data.topic}</h2>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {LEVELS.map((lvl) => {
          const block = data[lvl.key];
          const Icon = lvl.icon;
          return (
            <Card key={lvl.key} className="flex flex-col overflow-hidden p-0 shadow-card transition-shadow hover:shadow-elegant">
              <div className={`bg-gradient-to-br ${lvl.accent} p-5 text-white`}>
                <div className="flex items-center gap-2">
                  <div className="rounded-md bg-white/20 p-1.5 backdrop-blur-sm">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{lvl.label}</h3>
                    <p className="text-xs opacity-90">{lvl.desc}</p>
                  </div>
                </div>
              </div>
              <div className="flex-1 space-y-4 p-5">
                <p className="text-sm leading-relaxed text-foreground">{block.summary}</p>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">Analogy</p>
                  <p className="mt-1 text-sm italic leading-relaxed text-muted-foreground">{block.analogy}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">Example</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{block.example}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {data.keyTerms?.length > 0 && (
        <Card className="p-6 shadow-card">
          <h3 className="text-lg font-semibold text-foreground">Key terms</h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {data.keyTerms.map((kt) => (
              <div key={kt.term}>
                <dt className="text-sm font-semibold text-foreground">{kt.term}</dt>
                <dd className="mt-0.5 text-sm text-muted-foreground">{kt.definition}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
    </div>
  );
}
