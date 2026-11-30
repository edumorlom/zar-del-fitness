import { PageShell } from "./PageShell";
import { Hero } from "./Hero";
import { Marquee } from "./Marquee";
import { About } from "./About";
import { Programs } from "./Programs";
import { Method } from "./Method";
import { Results } from "./Results";
import { Vip } from "./Vip";
import { Visit } from "./Visit";
import { InstagramFeed } from "./InstagramFeed";
import { Press } from "./Press";
import { Team } from "./Team";
import { Faq } from "./Faq";
import { FinalCta } from "./FinalCta";
import { JsonLd } from "./JsonLd";
import { content, videos } from "@/lib/content";
import curated from "@db/instagram.json";
import { instagramProfile, latestInstagramPosts } from "@/lib/instagram";
import { routes } from "@/lib/public-routes";
import { otherLang, type Lang } from "@/lib/i18n";
import { faqLd, pageMetadata, webPageLd } from "@/lib/seo";

const alternates = routes.home;

export function homeMetadata(lang: Lang) {
  const { t, pages } = content(lang);
  return pageMetadata({
    lang,
    title: t.seo.inicio.titulo,
    description: t.seo.inicio.descripcion,
    path: pages.home,
    alternates,
    absoluteTitle: true,
    keywords: t.seo.palabrasClave,
  });
}

export function HomePage({ lang }: { lang: Lang }) {
  const c = content(lang);
  const { t } = c;
  return (
    <>
      <JsonLd
        data={[
          webPageLd({
            lang,
            path: c.pages.home,
            name: t.seo.inicio.titulo,
            description: t.seo.inicio.descripcion,
            about: "business",
            keywords: t.seo.palabrasClave,
          }),
          faqLd(lang),
        ]}
      />
      <PageShell lang={lang} alternate={alternates[otherLang(lang)]}>
        <Hero
          t={t.inicio}
          hashtag={c.hashtag}
          cta={c.onlineOffer}
          trailer={videos.trailer}
          featuredPress={c.featuredPress}
          chips={c.heroChips}
          cursorVideo={t.general.cursorVideo}
        />
        <Marquee label={t.cinta.descripcion} top={t.cinta.arriba} bottom={t.cinta.abajo} />
        <About lang={lang} />
        <Programs lang={lang} />
        <Method t={t.metodo} />
        <Results t={t.resultados} hashtag={c.hashtag} reviews={c.googleReviews} shots={c.transformations} />
        <Vip lang={lang} />
        <Visit lang={lang} />
        {instagramProfile && (
          <InstagramFeed profile={instagramProfile} text={t.actividadInstagram} lang={lang} initialPosts={latestInstagramPosts(curated)} />
        )}
        <Press lang={lang} />
        <Team lang={lang} />
        <Faq t={t.preguntas} faqs={c.faqs} askHref={c.links.waDudas} />
        <FinalCta lang={lang} />
      </PageShell>
    </>
  );
}
