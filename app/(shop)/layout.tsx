import { ShopShell } from "@/components/layout/ShopShell"

/** Public pages (home, packages, login…): the full footer. */
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <ShopShell footer="full">{children}</ShopShell>
}
