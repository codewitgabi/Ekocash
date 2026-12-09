import { getPackages } from "@/lib/packages"

import { AuthAside } from "./_components/AuthAside"

/** Sign-in pages: the form on the left, a reassurance panel on desktop. */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const packages = await getPackages()

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 pt-8 pb-16 sm:px-8 sm:pt-14 lg:grid-cols-2 lg:gap-16 lg:pt-10">
      <div className="mx-auto flex w-full max-w-md flex-col justify-center lg:py-10">{children}</div>
      <AuthAside samplePackage={packages[0]} />
    </div>
  )
}
