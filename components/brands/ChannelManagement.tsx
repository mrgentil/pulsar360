"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/app/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { brandsAPI } from "@/lib/api/brands";
import { channelLabel, channelStatus, CHANNELS } from "@/lib/labels";
import type { Brand, Channel } from "@/types/brand";

export default function ChannelManagement({
  brand,
  canManage,
  onChange,
}: {
  brand: Brand;
  canManage: boolean;
  onChange: () => Promise<void>;
}) {
  const [removing, setRemoving] = useState<Channel | null>(null);
  const [busy, setBusy] = useState(false);
  const missing = CHANNELS.filter((c) => !brand.channels.some((existing) => existing.type === c.type));

  async function run(action: () => Promise<void>, done: string, failed: string) {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      await onChange();
    } catch (err) {
      toast.error(errorMessage(err, failed));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="canaux" className="scroll-mt-6 rounded-2xl border bg-white p-6 pb-2">
      <h2 className="pb-4 text-lg">Canaux</h2>
      <ul>
        {brand.channels.map((channel) => (
          <li key={channel.id} className="flex min-h-16 items-center gap-4 border-t">
            <div className="grow">
              <p className="font-semibold">{channelLabel(channel.type)}</p>
              <p className="text-sm text-muted">{channelStatus(channel.status)}</p>
            </div>
            {canManage && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Retirer ${channelLabel(channel.type)}`}
                onClick={() => setRemoving(channel)}
              >
                <Trash2 aria-hidden="true" strokeWidth={1.6} />
              </Button>
            )}
          </li>
        ))}
        {brand.channels.length === 0 && <li className="border-t py-4 text-soft">Aucun canal pour l’instant</li>}
      </ul>

      {canManage && missing.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t py-4">
          <span className="mr-1 text-soft">Ajouter</span>
          {missing.map((channel) => (
            <Button
              key={channel.type}
              variant="outline"
              className="px-3.5"
              disabled={busy}
              onClick={() =>
                run(
                  () => brandsAPI.createChannel(brand.id, { type: channel.type, provider: channel.provider }),
                  `${channel.label} ajouté`,
                  "Le canal n’a pas pu être ajouté"
                )
              }
            >
              <Plus aria-hidden="true" />
              {channel.label}
            </Button>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!removing}
        title={removing ? `Retirer ${channelLabel(removing.type)} ?` : ""}
        text="Les publications prévues sur ce canal seront supprimées aussi."
        action="Retirer le canal"
        onClose={() => setRemoving(null)}
        onConfirm={() =>
          removing &&
          run(
            () => brandsAPI.deleteChannel(brand.id, removing.id),
            `${channelLabel(removing.type)} retiré`,
            "Le canal n’a pas pu être retiré"
          )
        }
      />
    </section>
  );
}
