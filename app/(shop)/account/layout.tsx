import { AccountNav } from "./_components/AccountNav"

/** Account area: section links on top, the page below. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 pt-8 pb-20 sm:px-8 sm:pt-12">
      <AccountNav />
      <div className="mt-10">{children}</div>
    </div>
  )
}
