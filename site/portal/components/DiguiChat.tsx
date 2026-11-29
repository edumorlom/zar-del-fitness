import { chatIdentity } from "~/lib/chat-identity";
import { DiguiWidget } from "./DiguiWidget";

export async function DiguiChat() {
  const identity = await chatIdentity();
  return identity && <DiguiWidget {...identity} />;
}
