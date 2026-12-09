import { permanentRedirect } from "next/navigation";

export default function LangliaLegacyRedirectPage() {
  permanentRedirect("/planets/langlia");
}
