"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="commerce-empty"><h1>Something went wrong</h1><p>We could not load this page. Please try again.</p><button className="commerce-primary" type="button" onClick={reset}>Try again</button><span className="sr-only">Reference: {error.digest ?? "unavailable"}</span></main>;
}
