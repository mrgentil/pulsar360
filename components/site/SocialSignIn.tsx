import { Button } from "@/components/ui/button";
import { apiBaseURL } from "@/lib/api";

export default function SocialSignIn() {
  return (
    <>
      <div className="flex items-center gap-4 text-muted">
        <span className="h-px grow bg-line" />
        ou
        <span className="h-px grow bg-line" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button asChild variant="outline">
          <a href={`${apiBaseURL}/auth/google`}>Google</a>
        </Button>
        <Button asChild variant="outline">
          <a href={`${apiBaseURL}/auth/facebook`}>Facebook</a>
        </Button>
      </div>
    </>
  );
}
