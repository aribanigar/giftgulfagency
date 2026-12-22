import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, webPageSchema, type WebPageType } from "@/lib/schema";
import { siteConfig } from "@/lib/site-config";

/** WebPage-type node plus a Home > page breadcrumb, for one-level static pages. */
export function PageSchema({
  type,
  name,
  description,
  path,
}: {
  type: WebPageType;
  name: string;
  description: string;
  path: string;
}) {
  return (
    <>
      <JsonLd data={webPageSchema({ type, name, description, path })} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", url: siteConfig.url },
          { name, url: `${siteConfig.url}${path}` },
        ])}
      />
    </>
  );
}
