/** Stand-in for next/navigation. A story can set the current path with parameters.pathname. */
export const route = { pathname: "/admin" };

export function usePathname() {
  return route.pathname;
}

export function useRouter() {
  const noop = (..._args: unknown[]) => {};
  return { push: noop, replace: noop, refresh: noop, back: noop, forward: noop, prefetch: noop };
}

export function useSearchParams() {
  return new URLSearchParams();
}
