import { getPackages } from "@/lib/packages";
import { getSiteSettings } from "@/lib/settings";

import { DeliveryPromise } from "./_components/DeliveryPromise";
import { FaqPreview } from "./_components/FaqPreview";
import { FinalCta } from "./_components/FinalCta";
import { Hero } from "./_components/Hero";
import { HowItWorks } from "./_components/HowItWorks";
import { PackageTeaser } from "./_components/PackageTeaser";
import { SmoothScroll } from "./_components/SmoothScroll";
import { UsernameSafety } from "./_components/UsernameSafety";
import { WhyUs } from "./_components/WhyUs";

export default async function HomePage() {
  const [settings, packages] = await Promise.all([
    getSiteSettings(),
    getPackages(),
  ]);

  return (
    <>
      <SmoothScroll />
      <Hero settings={settings} samplePackage={packages[0]} />
      <PackageTeaser />
      <HowItWorks />
      <WhyUs />
      <DeliveryPromise settings={settings} />
      <UsernameSafety />
      <FaqPreview settings={settings} />
      <FinalCta />
    </>
  );
}
