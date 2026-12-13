import { useEffect, useState } from "react";

import { appendStoredQuery } from "@/lib/funnel-session";

/** Same URL on the server and the first client render, then the stored query string is appended. */
export function useTrackedHref(url: string): string {
  const [href, setHref] = useState(url);
  useEffect(() => {
    setHref(appendStoredQuery(url));
  }, [url]);
  return href;
}
