import { GalleryClient } from "@/components/GalleryClient";
import { getPublishedWorks, getSiteSettings } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [works, settings] = await Promise.all([
    getPublishedWorks(),
    getSiteSettings(),
  ]);

  return <GalleryClient initialWorks={works} settings={settings} />;
}
