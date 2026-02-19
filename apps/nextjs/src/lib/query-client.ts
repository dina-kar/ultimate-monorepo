import { QueryClient } from "@tanstack/react-query";

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // With SSR, avoid refetching immediately on the client
        staleTime: 30 * 1000,
      },
    },
  });
