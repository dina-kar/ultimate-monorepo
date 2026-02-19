import { postContract } from "@acme/contracts";
import { initTsrReactQuery } from "@ts-rest/react-query/v5";

import { authClient } from "./auth";
import { getBaseUrl } from "./base-url";

export const tsr = initTsrReactQuery(postContract, {
  baseUrl: getBaseUrl(),
  baseHeaders: {
    "x-client-source": "expo",
    Cookie: () => authClient.getCookie() ?? "",
  },
  credentials: "include",
});
