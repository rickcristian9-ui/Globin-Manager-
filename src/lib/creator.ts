import "server-only";
import { cookies } from "next/headers";
import { HttpError, requireUser, type Profile } from "./auth";
import { checkPassword, sameSecret } from "./password";
import { verifyJwt } from "./session";
import { getSettings, type Settings } from "./settings";

export const CREATOR_COOKIE = "gm_creator";
// Senha do painel gravada como hash (scrypt): quem lê o código não vê a senha.
// A variável CREATOR_PASSWORD, se existir, substitui esta.
const CREATOR_HASH = "4befea15942f3d2f0f5b44763c6bdce0:94ef141e3a1d7391527e8869b1803f08408d724cb56ccb61a64872efeddbddc100b6965bd86900a1e132250154ed5013c471baaa3c6784be829c4df76ed55393";

export function isCreatorPassword(password: string): boolean {
  const env = process.env.CREATOR_PASSWORD;
  return env ? sameSecret(password, env) : checkPassword(password, CREATOR_HASH);
}
export const isCreator = async () => verifyJwt((await cookies()).get(CREATOR_COOKIE)?.value) === "creator";

export interface Panel { creator: boolean; settings: Settings; actor: Profile | null }

/** Painel: quem entrou com a senha do Criador (tudo) ou quem tem o cargo WL (patentes, cargos e solicitações). */
export async function requirePanel(): Promise<Panel> {
  if (await isCreator()) return { creator: true, settings: await getSettings(), actor: null };
  const c = await requireUser().catch(() => null);
  if (!c?.user.special?.includes("WL")) throw new HttpError(401, "Entre com a senha do Criador ou tenha o cargo WL.");
  return { creator: false, settings: c.settings, actor: c.user };
}
/** Configurações: senha do Criador ou militar com settings.manage. */
export async function requireOwner(): Promise<{ settings: Settings; actorId: string | null }> {
  if (await isCreator()) return { settings: await getSettings(), actorId: null };
  const c = await requireUser("settings.manage", true);
  return { settings: c.settings, actorId: c.user.id };
}
