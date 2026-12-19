"use client";

import { useEffect } from "react";
import ErrorState from "@/components/ui/ErrorState";

// Next.js shows this page when something breaks while a page is drawn
export default function ErrorPage({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-24">
      <ErrorState
        title="This page didn't load"
        text="Something broke on our side. Trying again often helps."
        onRetry={() => retry()}
      />
    </main>
  );
}
