/**
 * The stories have no server: every call to /api/… answers « ok » after a short wait, so the hub's
 * real CRM components (create, edit, delete, export) can be clicked without an error.
 */
const realFetch = window.fetch.bind(window);

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const path = url.startsWith("http") ? new URL(url).pathname : url;
  if (!path.startsWith("/api/")) return realFetch(input, init);
  await new Promise((r) => setTimeout(r, 350));
  const body = path === "/api/admin/confirmer" ? { confirmed: true } : { ok: true, id: "demo" };
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
};

export {};
