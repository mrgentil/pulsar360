import Image from "next/image";
import { imageURL } from "@/lib/image";
import { cn, initials } from "@/lib/utils";
import type { User } from "@/types/brand";

export default function Avatar({ user, className }: { user: Pick<User, "name" | "email" | "avatarUrl">; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#dfe7ec] text-sm font-semibold text-night", className)}
    >
      {user.avatarUrl ? (
        <Image src={imageURL(user.avatarUrl)!} alt="" fill className="object-cover" referrerPolicy="no-referrer" />
      ) : (
        initials(user.name || user.email)
      )}
    </span>
  );
}
