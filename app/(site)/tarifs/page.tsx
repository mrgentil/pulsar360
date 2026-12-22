import type { Metadata } from "next";
import Pricing from "@/components/site/Pricing";

export const metadata: Metadata = {
  title: "Tarifs",
  description: "14 jours d’essai gratuit, puis 3 $, 9 $ ou 25 $ par mois. Paiement par M-Pesa, Orange Money ou Airtel Money.",
};

const FAQ = [
  {
    q: "Faut-il payer pour commencer ?",
    a: "Non. Chaque compte démarre par 14 jours d’essai gratuit avec tout le forfait Pro. Vous choisissez votre forfait pendant ou après l’essai.",
  },
  {
    q: "Comment payer ?",
    a: "Dans votre espace, page Abonnement : choisissez un forfait, envoyez le montant par M-Pesa, Orange Money ou Airtel Money, puis indiquez la référence reçue par SMS. Votre forfait est activé dès la vérification.",
  },
  {
    q: "Que se passe-t-il à la fin de l’essai ou du forfait ?",
    a: "Votre compte passe en lecture seule : rien n’est supprimé, vous voyez toujours vos marques et vos contenus, et les liens déjà envoyés à vos clients marchent encore. Pour créer ou envoyer de nouveaux contenus, choisissez un forfait.",
  },
  {
    q: "Puis-je changer de forfait ?",
    a: "Vous pouvez prolonger votre forfait ou passer à un forfait supérieur à tout moment. Les jours qui restaient sont convertis en jours du nouveau forfait : vous ne perdez rien.",
  },
  {
    q: "Qui paie quand on travaille en équipe ?",
    a: "Le propriétaire de la marque. Les personnes qu’il invite profitent de son forfait sans rien payer.",
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-16 px-5 py-16 sm:px-8 md:py-24">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl leading-[1.1] tracking-tight md:text-5xl">Tarifs</h1>
        <p className="max-w-[640px] text-lg text-soft">
          Essayez tout pendant 14 jours, gratuitement. Ensuite, choisissez le forfait qui correspond à votre activité.
        </p>
      </div>
      <Pricing />
      <section aria-labelledby="faq" className="flex max-w-[760px] flex-col gap-6">
        <h2 id="faq" className="text-2xl tracking-tight">Questions fréquentes</h2>
        <dl className="flex flex-col">
          {FAQ.map((item) => (
            <div key={item.q} className="border-t py-5">
              <dt className="font-semibold">{item.q}</dt>
              <dd className="mt-1.5 text-soft">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
