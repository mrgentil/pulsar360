"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Avatar from "@/components/app/Avatar";
import BrandMark from "@/components/app/BrandMark";
import { useSession } from "@/components/app/Session";
import { errorMessage } from "@/lib/api";
import { brandsAPI } from "@/lib/api/brands";
import { ROLES } from "@/lib/labels";
import type { Brand } from "@/types/brand";

/** Les personnes de vos marques, et seulement celles-là. */
export default function TeamPage() {
  const { user, brands } = useSession();
  const [details, setDetails] = useState<Brand[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all(brands.map((b) => brandsAPI.get(b.id)))
      .then((data) => active && setDetails(data))
      .catch((err) => active && setError(errorMessage(err, "L’équipe n’a pas pu être chargée.")));
    return () => {
      active = false;
    };
  }, [brands]);

  return (
    <>
      <h1 className="flex min-h-11 items-center text-[28px] leading-tight tracking-tight">Équipe</h1>

      {error && <p role="alert" className="text-danger">{error}</p>}
      {!error && !details && <p role="status" className="text-soft">Chargement de l’équipe</p>}
      {details?.length === 0 && (
        <p className="text-soft">
          Votre équipe apparaîtra ici dès que vous aurez{" "}
          <Link href="/dashboard/brands?nouvelle=1" className="text-ink underline underline-offset-4">
            créé une marque
          </Link>
        </p>
      )}

      {details?.map((brand) => (
        <section key={brand.id} className="rounded-2xl border bg-white p-6 pb-2">
          <div className="flex flex-wrap items-center gap-3 pb-4">
            <BrandMark brand={brand} />
            <h2 className="mr-auto text-lg">{brand.name}</h2>
            <Link href={`/dashboard/brands/${brand.id}#equipe`} className="py-2 underline underline-offset-4">
              Gérer l’équipe<span className="sr-only"> de {brand.name}</span>
            </Link>
          </div>
          <ul>
            {brand.members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t py-3">
                <Avatar user={member.user} />
                <div className="min-w-0 flex-[1_1_180px]">
                  <p className="truncate font-semibold">
                    {member.user.name || member.user.email}
                    {member.user.id === user.id && <span className="font-normal text-muted"> (vous)</span>}
                  </p>
                  {member.user.name && <p className="truncate text-sm text-muted">{member.user.email}</p>}
                </div>
                <div className="sm:w-72">
                  <p className="font-medium">{ROLES[member.role].label}</p>
                  <p className="text-sm text-muted">{ROLES[member.role].can}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
