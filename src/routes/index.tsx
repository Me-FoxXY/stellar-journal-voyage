import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const Experience = lazy(() =>
  import("@/components/cosmos/Experience").then((m) => ({ default: m.Experience })),
);

const title = "Cosmic Observatory — Explore the Universe in 3D";
const description =
  "Step inside a futuristic observatory: fly through a living 3D solar system, investigate planets, stars and nebulae, log discoveries and build your own habitable world.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Fallback() {
  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <div className="label-mono animate-cosmic-pulse">Calibrating telescope…</div>
    </div>
  );
}

function Index() {
  return (
    <main>
      <h1 className="sr-only">Cosmic Observatory — an immersive 3D universe</h1>
      <ClientOnly fallback={<Fallback />}>
        <Suspense fallback={<Fallback />}>
          <Experience />
        </Suspense>
      </ClientOnly>
    </main>
  );
}
