import { postContract } from "@acme/contracts";
import { initTsrReactQuery } from "@ts-rest/react-query/v5";

const resolveBaseUrl = () => {
  if (typeof window === "undefined") {
    return (
      process.env.API_INTERNAL_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:8000"
    );
  }

  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
};

export const tsr = initTsrReactQuery(postContract, {
  baseUrl: resolveBaseUrl(),
  baseHeaders: {
    "x-client-source": "nextjs",
  },
  credentials: "include",
});
