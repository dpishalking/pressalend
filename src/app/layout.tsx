import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const sans = Source_Sans_3({
  variable: "--font-sans",
  subsets: ["latin", "cyrillic"],
});

const serif = Source_Serif_4({
  variable: "--font-serif",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "Retro Pressa — каким был мир в день его рождения?",
    template: "%s | Retro Pressa",
  },
  description: "Персональный газетный выпуск о мире в день рождения: события, люди, кино, музыка и атмосфера эпохи.",
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "Retro Pressa",
    title: "Retro Pressa — каким был мир в день его рождения?",
    description: "Персональная история мира в день рождения.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Retro Pressa",
    description: "Персональная история мира в день рождения.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
  const ymId = process.env.NEXT_PUBLIC_METRIKA_ID;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Retro Pressa",
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Web",
    inLanguage: "ru",
    description: metadata.description,
  };

  return (
    <html lang="ru" className={`${sans.variable} ${serif.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        {gtmId ? (
          <Script id="gtm" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});(function(w,d,s,l,i){var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f)})(window,document,'script','dataLayer','${gtmId}');`}
          </Script>
        ) : null}
        {ymId ? (
          <Script id="metrika" strategy="afterInteractive">
            {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js','ym');(function(){try{var u=new URL(location.href);if(u.searchParams.has('access')||u.searchParams.has('share')){u.searchParams.delete('access');u.searchParams.delete('share');history.replaceState(history.state,'',u.pathname+u.search+u.hash);}}catch(e){}ym(${Number(ymId)},'init',{clickmap:true,trackLinks:true,accurateTrackBounce:true,ut:'noindex'});})();`}
          </Script>
        ) : null}
        {children}
      </body>
    </html>
  );
}
