import HeroSection from "@/components/HeroSection";
import WhyChooseSection from "@/components/WhyChooseSection";
import CatalogSection from "@/components/CatalogSection";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import { useSEO } from "@/hooks/useSEO";

const HOME_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "AutoPartsStore",
    "name": "KUDO Original Parts",
    "url": "https://kudo.uz",
    "logo": "https://kudo.uz/og-image.png",
    "image": "https://kudo.uz/og-image.png",
    "description": "Toshkentda original avtomobil ehtiyot qismlari. KUDO — Koreyalik va Yapon avto zapchastlar ulgurji va chakana savdosi.",
    "telephone": "+998997364444",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Toshkent, O'zbekiston",
      "addressLocality": "Toshkent",
      "addressCountry": "UZ"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": 41.2995,
      "longitude": 69.2401
    },
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],
        "opens": "09:00",
        "closes": "18:00"
      }
    ],
    "sameAs": [
      "https://t.me/kudo_original",
      "https://instagram.com/kudo_original"
    ]
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "url": "https://kudo.uz",
    "name": "KUDO Original Parts",
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": "https://kudo.uz/products?q={search_term_string}"
      },
      "query-input": "required name=search_term_string"
    }
  }
];

const Index = () => {
  useSEO({
    title: "KUDO Original Parts — Avtomobil ehtiyot qismlari Toshkent | Автозапчасти Ташкент",
    description: "KUDO — Toshkentda original Koreya va Yapon avtomobil ehtiyot qismlari. Hyundai, Kia, Toyota, Nexia uchun zapchastlar. Ulgurji va chakana. ☎ +998 99 736-44-44",
    canonical: "https://kudo.uz/",
    jsonLd: HOME_JSON_LD,
  });

  return (
    <main>
      <HeroSection />
      <WhyChooseSection />
      <CatalogSection />
      <ContactSection />
      <Footer />
    </main>
  );
};

export default Index;
