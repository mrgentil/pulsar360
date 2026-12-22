"use client";

import Image from "next/image";
import { useState } from "react";
import { imageURL } from "@/lib/image";
import { cn, initials } from "@/lib/utils";

function readableOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.22 ? "#0b2a40" : "#fff";
}

/** Logo de la marque, ou ses initiales sur sa couleur principale. */
export default function BrandMark({
  brand,
  className,
}: {
  brand: { name: string; logoUrl: string | null; primaryColor: string | null };
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const color = /^#[0-9a-f]{6}$/i.test(brand.primaryColor ?? "") ? brand.primaryColor! : "#063454";
  const showLogo = brand.logoUrl && failed !== brand.logoUrl;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg text-[13px] font-semibold",
        showLogo && "border bg-white",
        className
      )}
      style={showLogo ? undefined : { background: color, color: readableOn(color) }}
    >
      {showLogo ? (
        <Image src={imageURL(brand.logoUrl)!} alt="" fill className="object-contain" onError={() => setFailed(brand.logoUrl)} />
      ) : (
        initials(brand.name)
      )}
    </span>
  );
}
