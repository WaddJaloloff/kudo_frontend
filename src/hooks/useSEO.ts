import { useEffect } from "react";

interface SEOOptions {
  title: string;
  description: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  jsonLd?: object | object[];
}

const BASE_URL = "https://kudo.uz";
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.png`;

function upsertMeta(name: string, content: string, isProperty = false) {
  const attr = isProperty ? "property" : "name";
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(url: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", url);
}

function upsertJsonLd(id: string, data: object | object[]) {
  let el = document.getElementById(id) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement("script");
    el.id = id;
    el.type = "application/ld+json";
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export function useSEO(opts: SEOOptions) {
  useEffect(() => {
    const prev = document.title;
    document.title = opts.title;

    upsertMeta("description", opts.description);
    upsertCanonical(opts.canonical ?? BASE_URL);

    // Open Graph
    upsertMeta("og:title", opts.ogTitle ?? opts.title, true);
    upsertMeta("og:description", opts.ogDescription ?? opts.description, true);
    upsertMeta("og:url", opts.canonical ?? BASE_URL, true);
    upsertMeta("og:image", opts.ogImage ?? DEFAULT_OG_IMAGE, true);

    // Twitter
    upsertMeta("twitter:title", opts.ogTitle ?? opts.title);
    upsertMeta("twitter:description", opts.ogDescription ?? opts.description);
    upsertMeta("twitter:image", opts.ogImage ?? DEFAULT_OG_IMAGE);

    if (opts.jsonLd) {
      upsertJsonLd("page-jsonld", opts.jsonLd);
    }

    return () => {
      document.title = prev;
    };
  }, [opts.title, opts.description, opts.canonical]);
}
