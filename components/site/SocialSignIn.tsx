import { Button } from "@/components/ui/button";
import { apiBaseURL } from "@/lib/api";

/** Boutons Google et Facebook. À l'inscription, le choix déjà fait part avec eux. */
export default function SocialSignIn({ intent }: { intent?: { type: string; organization?: string } }) {
  const query = intent
    ? `?${new URLSearchParams({ type: intent.type, ...(intent.organization?.trim() && { org: intent.organization.trim() }) })}`
    : "";
  return (
    <>
      <div className="flex items-center gap-4 text-muted">
        <span className="h-px grow bg-line" />
        {intent ? "ou continuer avec" : "ou"}
        <span className="h-px grow bg-line" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button asChild variant="outline">
          <a href={`${apiBaseURL}/auth/google${query}`}>Google</a>
        </Button>
        <Button asChild variant="outline">
          <a href={`${apiBaseURL}/auth/facebook${query}`}>Facebook</a>
        </Button>
      </div>
    </>
  );
}
