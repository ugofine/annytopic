import type { AnalysisResult } from "@/lib/analyze.functions";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Star,
  TrendingUp,
  ThumbsUp,
  ThumbsDown,
  Quote,
  Lightbulb,
  Sparkles,
  ExternalLink,
} from "lucide-react";

const sentimentColor = (s: string) =>
  s === "positive"
    ? "text-success"
    : s === "negative"
      ? "text-destructive"
      : "text-muted-foreground";

const sentimentBg = (s: string) =>
  s === "positive"
    ? "bg-success/10 text-success border-success/20"
    : s === "negative"
      ? "bg-destructive/10 text-destructive border-destructive/20"
      : "bg-muted text-muted-foreground border-border";

export function InsightsReport({ result }: { result: AnalysisResult }) {
  const { company, insights, reviewsAnalyzed } = result;

  return (
    <div className="space-y-6">
      {/* Header card */}
      <Card className="overflow-hidden shadow-card">
        <div className="bg-gradient-soft p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {company.logo ? (
                <img
                  src={company.logo}
                  alt={`${company.name} logo`}
                  className="h-14 w-14 rounded-lg border border-border bg-card object-contain p-1"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gradient-hero text-xl font-bold text-primary-foreground">
                  {company.name.charAt(0)}
                </div>
              )}
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  {company.name}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <span>{company.domain}</span>
                  {company.trustScore !== undefined && (
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                      {company.trustScore.toFixed(1)} TrustScore
                    </span>
                  )}
                  {company.numberOfReviews !== undefined && (
                    <span>{company.numberOfReviews.toLocaleString()} total reviews</span>
                  )}
                </div>
              </div>
            </div>
            <a
              href={`https://www.trustpilot.com/review/${company.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              View on Trustpilot <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="grid gap-6 border-t border-border p-6 sm:grid-cols-3 sm:p-8">
          <div>
            <div className="text-sm font-medium text-muted-foreground">Overall sentiment</div>
            <div
              className={`mt-1 text-2xl font-bold capitalize ${sentimentColor(insights.overallSentiment)}`}
            >
              {insights.overallSentiment}
            </div>
          </div>
          <div>
            <div className="text-sm font-medium text-muted-foreground">Sentiment score</div>
            <div className="mt-2 flex items-center gap-3">
              <div className="text-2xl font-bold text-foreground">{insights.sentimentScore}</div>
              <Progress value={insights.sentimentScore} className="h-2 flex-1" />
            </div>
          </div>
          <div>
            <div className="text-sm font-medium text-muted-foreground">Reviews analyzed</div>
            <div className="mt-1 flex items-center gap-2 text-2xl font-bold text-foreground">
              <Sparkles className="h-5 w-5 text-primary" />
              {reviewsAnalyzed}
            </div>
          </div>
        </div>
      </Card>

      {/* Summary */}
      <Card className="p-6 shadow-card">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-foreground">
          <TrendingUp className="h-5 w-5 text-primary" /> Executive summary
        </h3>
        <p className="text-base leading-relaxed text-muted-foreground">{insights.summary}</p>
      </Card>

      {/* Themes */}
      <Card className="p-6 shadow-card">
        <h3 className="mb-4 text-lg font-semibold text-foreground">Key themes</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {insights.themes.map((t, i) => (
            <div
              key={i}
              className="rounded-lg border border-border bg-card p-4 transition-colors hover:bg-accent/30"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-semibold text-foreground">{t.theme}</h4>
                <Badge variant="outline" className={sentimentBg(t.sentiment)}>
                  {t.sentiment}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{t.description}</p>
              <div className="mt-3 text-xs font-medium text-muted-foreground">
                {t.mentions} mentions
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Praises & Complaints */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6 shadow-card">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-success">
            <ThumbsUp className="h-5 w-5" /> What customers love
          </h3>
          <ul className="space-y-2.5">
            {insights.topPraises.map((p, i) => (
              <li key={i} className="flex gap-2.5 text-sm text-foreground">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-success" />
                {p}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-6 shadow-card">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-destructive">
            <ThumbsDown className="h-5 w-5" /> Pain points
          </h3>
          <ul className="space-y-2.5">
            {insights.topComplaints.map((c, i) => (
              <li key={i} className="flex gap-2.5 text-sm text-foreground">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-destructive" />
                {c}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Emotions */}
      {insights.customerEmotions.length > 0 && (
        <Card className="p-6 shadow-card">
          <h3 className="mb-4 text-lg font-semibold text-foreground">Customer emotions</h3>
          <div className="space-y-3">
            {insights.customerEmotions
              .sort((a, b) => b.weight - a.weight)
              .map((e, i) => (
                <div key={i}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium capitalize text-foreground">{e.emotion}</span>
                    <span className="text-muted-foreground">{Math.round(e.weight)}%</span>
                  </div>
                  <Progress value={e.weight} className="h-2" />
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Quotes */}
      <Card className="p-6 shadow-card">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Quote className="h-5 w-5 text-primary" /> Notable quotes
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          {insights.notableQuotes.map((q, i) => (
            <div
              key={i}
              className={`rounded-lg border p-4 text-sm italic ${
                q.sentiment === "positive"
                  ? "border-success/20 bg-success/5"
                  : "border-destructive/20 bg-destructive/5"
              }`}
            >
              "{q.quote}"
            </div>
          ))}
        </div>
      </Card>

      {/* Recommendations */}
      <Card className="bg-gradient-soft p-6 shadow-card">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Lightbulb className="h-5 w-5 text-primary" /> Recommended actions
        </h3>
        <ol className="space-y-3">
          {insights.recommendations.map((r, i) => (
            <li key={i} className="flex gap-3 text-sm text-foreground">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span className="pt-0.5 leading-relaxed">{r}</span>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
