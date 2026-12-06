import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Locale } from '@/lib/types';
import { getAllApps, getCategories } from '@/lib/apps';
import { getDictionary } from '@/lib/i18n';
import { StoreShell } from '@/components/StoreShell';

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
    zh: "Webapp Picks",
    en: "Webapp Picks",
  };

  const descriptions: Record<Locale, string> = {
    zh: "发现并安装适用于 FydeOS 的实用网页应用。涵盖新闻、工具、生产力等多种分类。",
    en: "Discover and install useful webapps for FydeOS. Covering news, tools, productivity and more.",
  };

  const appCount = getAllApps().length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Webapp Picks",
    url: `${BASE_URL}/${lang}`,
    description: descriptions[lang],
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web Browser",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.5",
      reviewCount: appCount,
    },
    image: `${BASE_URL}/og-image.png`,
  };

  return {
    title: titles[lang],
    description: descriptions[lang],
    alternates: {
      canonical: `${BASE_URL}/${lang}`,
      languages: {
        en: `${BASE_URL}/en`,
        zh: `${BASE_URL}/zh`,
      },
    },
    openGraph: {
      title: titles[lang],
      description: descriptions[lang],
      url: `${BASE_URL}/${lang}`,
    },
    other: {
      "script:ld+json": JSON.stringify(jsonLd),
    },
  };
}

export default async function HomePage({ params }: PageProps) {
  const { lang } = await params;

  if (!['zh', 'en'].includes(lang)) {
    notFound();
  }

  const dict = await getDictionary(lang);
  const apps = getAllApps();
  const categories = getCategories();

  return <StoreShell apps={apps} categories={categories} locale={lang} dict={dict} />;
}
