import Image from "next/image";
import { initials } from "@/lib/utils";
import type { User } from "@/types/brand";

export default function Avatar({ user }: { user: Pick<User, "name" | "email" | "avatarUrl"> }) {
  return (
    <span
      aria-hidden="true"
      className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#dfe7ec] text-sm font-semibold text-night"
    >
      {user.avatarUrl ? (
        <Image src={user.avatarUrl} alt="" fill className="object-cover" referrerPolicy="no-referrer" />
      ) : (
        initials(user.name || user.email)
      )}
    </span>
  );
}
