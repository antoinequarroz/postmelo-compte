import { forwardRef } from "react";

/** Stand-in for next/link: a plain link that does not leave the story. */
const Link = forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }>(function Link({ prefetch: _prefetch, onClick, ...props }, ref) {
  return <a ref={ref} {...props} onClick={(e) => (e.preventDefault(), onClick?.(e))} />;
});

export default Link;
