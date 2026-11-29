import { Header } from "./Header";
import { Footer } from "./Footer";
import { Reveals } from "./motion/Reveals";
import { headerContent } from "./header-content";
import type { Lang } from "@/lib/i18n";

export function PageShell({ lang, alternate, children }: { lang: Lang; alternate: string; children: React.ReactNode }) {
  return (
    <>
      <Header {...headerContent(lang, alternate)} />
      <main id="main">{children}</main>
      <Footer lang={lang} />
      <Reveals />
    </>
  );
}
