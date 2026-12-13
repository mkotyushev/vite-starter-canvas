import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Starter" },
      { name: "description", content: "A minimal blank starter page." },
      { property: "og:title", content: "Starter" },
      { property: "og:description", content: "A minimal blank starter page." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background">
      <h1 className="text-2xl font-medium text-muted-foreground">Start building.</h1>
    </main>
  );
}
