"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";

import { createQueryClient } from "~/lib/query-client";
import { tsr } from "~/lib/tsr";

export function QueryProvider(props: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <tsr.ReactQueryProvider>{props.children}</tsr.ReactQueryProvider>
    </QueryClientProvider>
  );
}
