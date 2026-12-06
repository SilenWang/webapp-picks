import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Locale } from '@/lib/types';
import { getDictionary } from '@/lib/i18n';

const BASE_URL = "https://webapp-picks.cc";

interface PageProps {
  params: Promise<{ lang: Locale }>;
}

export async function generateStaticParams() {
  return [{ lang: 'zh' }, { lang: 'en' }];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;

  const titles: Record<Locale, string> = {
    zh: "关于 - Webapp Picks",
    en: "About - Webapp Picks",
  };

  const descriptions: Record<Locale, string> = {
    zh: "了解 Webapp Picks 的由来和收录标准",
    en: "Learn about the origin and selection criteria of Webapp Picks",
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Webapp Picks",
    url: BASE_URL,
    logo: `${BASE_URL}/og-image.png`,
    sameAs: ["https://github.com/sylenswong/webapp-picks"],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: "qiumin14@163.com",
    },
    founder: {
      "@type": "Person",
      name: "Sylens Wong",
    },
  };

  return {
    title: titles[lang],
    description: descriptions[lang],
    alternates: {
      canonical: `${BASE_URL}/${lang}/about`,
      languages: {
        en: `${BASE_URL}/en/about`,
        zh: `${BASE_URL}/zh/about`,
      },
    },
    openGraph: {
      title: titles[lang],
      description: descriptions[lang],
      url: `${BASE_URL}/${lang}/about`,
    },
    other: {
      "script:ld+json": JSON.stringify(jsonLd),
    },
  };
}

export default async function AboutPage({ params }: PageProps) {
  const { lang } = await params;

  if (!['zh', 'en'].includes(lang)) {
    notFound();
  }

  const dict = await getDictionary(lang);

  return (
    <div className="about-shell">
      <div className="about-top">
        <Link href={`/${lang}`} className="about-back">
          <ArrowLeft size={16} strokeWidth={1.9} />
          {dict.about?.back}
        </Link>
        <Link href={`/${lang}`} className="brand" aria-label="Webapp Picks">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-logo" src="/icons/icon.svg" alt="" width={30} height={30} />
          <span className="brand-text">
            <span className="brand-name">Webapp Picks</span>
            <span className="brand-sub">{lang === 'zh' ? '精选网页应用' : 'Curated web apps'}</span>
          </span>
        </Link>
      </div>

      <main className="about-page">
        <span className="mono-label">ABOUT</span>
        <h1>{dict.about?.title}</h1>

        <section className="about-section">
          <h2 className="mono-label">{dict.about?.origin}</h2>
          <p>{dict.about?.originContent}</p>
        </section>

        <section className="about-section">
          <h2 className="mono-label">{dict.about?.criteria}</h2>
          <p>{dict.about?.criteriaContent}</p>
        </section>
      </main>
    </div>
  );
}
