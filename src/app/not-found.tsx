import type { Metadata } from "next";
import { Container, HairlineLinks, PageHero } from "@/components/editorial";
import { sections } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Page not found | Gifts Gulf Advertising",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div>
      <PageHero
        eyebrow="404"
        title="We couldn't find that page"
        intro="It may have moved when we reorganised the site. Try one of our services below, or get in touch and we'll point you to the right place."
        cta={{ href: "/contact", label: "Contact us" }}
        size="md"
      />
      <Container className="py-16">
        <HairlineLinks
          items={[
            ...sections.map((s) => ({ href: `/${s.slug}`, title: s.name })),
            { href: "/directory", title: "Full directory of products and guides" },
            { href: "/blog", title: "Guides and articles" },
          ]}
        />
      </Container>
    </div>
  );
}
