/** Small stand-ins for the parts of Next.js that the pages use. Addresses live after the # sign. */
import { useSyncExternalStore } from "react";

const onHash = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
export const usePathname = () => useSyncExternalStore(onHash, () => location.hash.slice(1) || "/student");

export default function Link({ href, ...rest }: React.ComponentProps<"a"> & { href: string }) {
  return <a href={`#${href}`} {...rest} />;
}
