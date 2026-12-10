/** Stand-in for next/navigation. A story can set the current path with parameters.pathname. */
export const route = { pathname: "/admin" };

export function usePathname() {
  return route.pathname;
}

export function useRouter() {
  return { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };
}

export function useSearchParams() {
  return new URLSearchParams();
}
