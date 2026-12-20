import { AboutPageView } from "@/components/about/about-page";
import { fetchPublicStoreSettings } from "@/lib/store-settings";

export const metadata = {
  title: "About Us",
  description:
    "Learn about ONE OF A KIND FASHION, an Edmonton boutique for Indian ethnic clothing and jewellery.",
};

export default async function AboutPage() {
  const settings = await fetchPublicStoreSettings();
  return (
    <>
      <link rel="preconnect" href="https://www.google.com" />
      <link rel="preconnect" href="https://maps.gstatic.com" crossOrigin="" />
      <link rel="dns-prefetch" href="https://maps.googleapis.com" />
      <AboutPageView settings={settings} />
    </>
  );
}
