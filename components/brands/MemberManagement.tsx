"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Avatar from "@/components/app/Avatar";
import ConfirmDialog from "@/components/app/ConfirmDialog";
import { useSession } from "@/components/app/Session";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import FormAlert from "@/components/form/FormAlert";
import Shake from "@/components/form/Shake";
import { useValidation } from "@/components/form/useValidation";
import { Field } from "@/components/ui/field";
import { fieldClass, Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { isPlanLimit, notifyError } from "@/lib/notify";
import { email as emailRule, required } from "@/lib/validation";
import { brandsAPI } from "@/lib/api/brands";
import { ROLES } from "@/lib/labels";
import { Role, type Brand, type Member } from "@/types/brand";

const ASSIGNABLE = [Role.ADMIN, Role.EDITOR, Role.VIEWER];
const nameOf = (member: Member) => member.user.name || member.user.email;

export default function MemberManagement({
  brand,
  canManage,
  onChange,
}: {
  brand: Brand;
  canManage: boolean;
  onChange: () => Promise<void>;
}) {
  const { user } = useSession();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(Role.EDITOR);
  const [error, setError] = useState("");
  const [overLimit, setOverLimit] = useState(false);
  const v = useValidation(
    { "member-email": email },
    { "member-email": [required("Indiquez l’adresse e-mail de la personne"), emailRule] }
  );

  async function add(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!v.validate()) return;
    setBusy(true);
    try {
      await brandsAPI.addMember(brand.id, { email: email.trim().toLowerCase(), role });
      toast.success("Membre ajouté");
      setAdding(false);
      setEmail("");
      v.reset();
      await onChange();
    } catch (err) {
      setError(errorMessage(err, "Le membre n’a pas pu être ajouté"));
      setOverLimit(isPlanLimit(err));
    } finally {
      setBusy(false);
    }
  }

  async function run(action: () => Promise<void>, done: string, failed: string) {
    try {
      await action();
      toast.success(done);
      await onChange();
    } catch (err) {
      notifyError(err, failed);
    }
  }

  return (
    <section id="equipe" className="scroll-mt-6 rounded-2xl border bg-white p-6 pb-2">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 pb-3">
        <h2 className="text-lg">Équipe</h2>
        {canManage && (
          <Button variant="outline" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" />
            Ajouter un membre
          </Button>
        )}
      </div>
      <ul>
        {brand.members.map((member) => {
          const editable = canManage && member.role !== Role.OWNER && member.user.id !== user.id;
          return (
            <li key={member.id} className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 border-t py-3">
              <Avatar user={member.user} />
              <div className="min-w-0 flex-[1_1_160px]">
                <p className="truncate font-semibold">
                  {nameOf(member)}
                  {member.user.id === user.id && <span className="font-normal text-muted"> (vous)</span>}
                </p>
                {member.user.name && <p className="truncate text-sm text-muted">{member.user.email}</p>}
              </div>
              {editable ? (
                <div className="flex items-center gap-1">
                  <select
                    aria-label={`Rôle de ${nameOf(member)}`}
                    className="min-h-11 rounded-[10px] border border-control bg-white px-3"
                    value={member.role}
                    onChange={(e) =>
                      run(
                        () => brandsAPI.updateMemberRole(brand.id, member.id, e.target.value as Role),
                        "Rôle modifié",
                        "Le rôle n’a pas pu être modifié"
                      )
                    }
                  >
                    {ASSIGNABLE.map((r) => (
                      <option key={r} value={r}>
                        {ROLES[r].label}
                      </option>
                    ))}
                  </select>
                  <Button variant="ghost" size="icon" aria-label={`Retirer ${nameOf(member)}`} onClick={() => setRemoving(member)}>
                    <Trash2 aria-hidden="true" strokeWidth={1.6} />
                  </Button>
                </div>
              ) : (
                <span className="text-soft">{ROLES[member.role].label}</span>
              )}
            </li>
          );
        })}
      </ul>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un membre</DialogTitle>
            <DialogDescription>La personne doit déjà avoir un compte Pulsar360.</DialogDescription>
          </DialogHeader>
          <form onSubmit={add} noValidate className="flex flex-col gap-5">
            <Field id="member-email" label="E-mail" error={v.errorOf("member-email")}>
              <Input
                {...v.field("member-email", false)}
                type="email"
                inputMode="email"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field id="member-role" label="Rôle" hint={ROLES[role].can}>
              <select
                id="member-role"
                className={fieldClass}
                aria-describedby="member-role-note"
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
              >
                {ASSIGNABLE.map((r) => (
                  <option key={r} value={r}>
                    {ROLES[r].label}
                  </option>
                ))}
              </select>
            </Field>
            <FormAlert message={error} />
            {overLimit && (
              <Link href="/dashboard/abonnement" className="-mt-2 self-start font-semibold underline underline-offset-4">
                Voir les forfaits
              </Link>
            )}
            <Shake trigger={v.attempts} className="flex flex-wrap justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setAdding(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Ajout en cours" : "Ajouter"}
              </Button>
            </Shake>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!removing}
        title={removing ? `Retirer ${nameOf(removing)} ?` : ""}
        text={`Cette personne n’aura plus accès à ${brand.name}.`}
        action="Retirer"
        onClose={() => setRemoving(null)}
        onConfirm={() =>
          removing &&
          run(() => brandsAPI.removeMember(brand.id, removing.id), "Membre retiré", "Le membre n’a pas pu être retiré")
        }
      />
    </section>
  );
}
