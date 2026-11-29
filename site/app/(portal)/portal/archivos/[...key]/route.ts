import { canManage, isTeam, type Scope } from "~/lib/access";
import { getViewer } from "~/lib/auth";
import { LATEST_PHOTO_KEY } from "~/lib/data";
import { managedProfileKey, FILE_KEY } from "~/lib/photo-file";
import { db } from "~/lib/db";
import { bucketFromEnv, signedUrl } from "~/lib/storage";

// Cloudflare guarda un 404 de un .jpg unos minutos si no se le dice nada: el que no puede verlo no tiene que tapárselo
// al que sí.
const notFound = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "private, no-store" } });

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  const match = FILE_KEY.exec(key);
  const viewer = await getViewer();
  if (!match || !viewer || viewer === "unregistered") return notFound();

  const { rows } = await db.query<{ id: number; scopes: Scope[]; coach_id: number | null; latest: string | null; photo_url: string | null; progress: boolean }>(
    `select u.id, u.scopes, u.coach_id, u.photo_url, ${LATEST_PHOTO_KEY} as latest,
            exists (select 1 from progress_photos where client_id = u.id and key = $2) as progress
     from users u where u.external_id = $1`,
    [match[1], key]
  );
  const owner = rows[0];
  const legacyProfile = owner?.photo_url?.split("?")[0] === `/archivos/${key}`;
  if (match[2].startsWith("progreso/") && !owner?.progress && !legacyProfile) return notFound();
  const generatedProfile = match[2].startsWith("perfil/");
  if (generatedProfile && key !== managedProfileKey(owner?.photo_url)) return notFound();
  const profile = generatedProfile || match[2] === "foto" || key === owner?.latest;
  const allowed =
    owner && (viewer.id === owner.id || (profile ? isTeam(viewer) || isTeam(owner) : canManage(viewer, owner)));
  if (!allowed) return notFound();

  const bucket = bucketFromEnv();
  if (!bucket) return new Response("Faltan las variables del bucket", { status: 503 });
  return new Response(null, {
    status: 302,
    headers: { Location: signedUrl(bucket, key), "Cache-Control": "private, max-age=240" },
  });
}
