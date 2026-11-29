import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Icon } from "@/components/Icon";
import { whatsapp } from "@/lib/site-address";
import { pick } from "@/lib/i18n";
import { SIGN_OUT } from "@/lib/portal-path";
import { SignOut } from "~/components/SignOut";
import { SiteHeader } from "~/components/SiteHeader";
import { Title } from "~/components/Title";
import { getViewer } from "~/lib/auth";
import { getLang } from "~/lib/lang";

export const generateMetadata = async (): Promise<Metadata> => ({ title: pick(await getLang())("Sin acceso", "No access") });

export default async function NoAccessPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/portal/ingresar");
  if (viewer !== "unregistered") redirect("/portal");
  const email = (await currentUser())?.primaryEmailAddress?.emailAddress;
  const lang = await getLang();
  const tr = pick(lang);

  return (
    <>
      <SiteHeader login={{ ...SIGN_OUT, label: tr(SIGN_OUT.label, "Sign out") }} lang={lang} />
      <main id="main" className="login">
        <div className="panel intro">
          <p className="eyebrow">
            <span className="dot" /> {tr("Mi progreso", "My progress")}
          </p>
          <Title as="h1" className="h2" intro plain={tr("Correo", "Email")} accent={tr("sin registrar", "not registered")} />
          <p className="panel__lead">
            {tr(
              <>Pedile a tu coach que registre {email ? <b>{email}</b> : "tu correo"} o entrá con otro.</>,
              <>Ask your coach to register {email ? <b>{email}</b> : "your email"} or sign in with another.</>
            )}
          </p>
          <div className="panel__actions">
            <a className="btn btn--gold" href={whatsapp(tr("Hola! Quiero entrar a Mi progreso.", "Hi! I'd like to access the member portal."))} target="_blank" rel="noopener">
              <Icon name="wa" />
              {tr("Escribinos", "Message us")}
            </a>
            <SignOut label={tr("Salir", "Sign out")} />
          </div>
        </div>
      </main>
    </>
  );
}
