import Image from "next/image";
import type { ReactNode } from "react";
import { channelLabel } from "@/lib/labels";
import type { ChannelType } from "@/types/brand";

type Version = { channel: ChannelType; text: string };

/** Le texte tel qu'il sortira. Les canaux qui partagent le même texte sont regroupés. */
export default function Versions({
  versions,
  image,
  footer,
}: {
  versions: Version[];
  image: string | null;
  footer?: (channels: ChannelType[], text: string) => ReactNode;
}) {
  const groups: { channels: ChannelType[]; text: string }[] = [];
  for (const { channel, text } of versions) {
    const group = groups.find((g) => g.text === text);
    if (group) group.channels.push(channel);
    else groups.push({ channels: [channel], text });
  }

  return (
    <div className="flex flex-col gap-6">
      {image && (
        <Image
          src={image}
          alt="Image du contenu"
          priority
          width={960}
          height={960}
          className="h-auto max-h-[480px] w-full rounded-xl bg-paper object-contain"
        />
      )}
      {groups.map((group) => (
        <section key={group.channels.join()} className="border-t pt-5 first:border-t-0 first:pt-0">
          <h3 className="pb-2 text-base">{group.channels.map(channelLabel).join(", ")}</h3>
          <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed">{group.text}</p>
          {footer?.(group.channels, group.text)}
        </section>
      ))}
    </div>
  );
}
