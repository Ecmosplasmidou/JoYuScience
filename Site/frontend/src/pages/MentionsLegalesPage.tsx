export function MentionsLegalesPage() {
  return (
    <div>
      <section className="bg-[#faf8f3] border-b border-[#e4ded0] py-16">
        <div className="max-w-[960px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
            Cadre Réglementaire &amp; Transparence
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium text-[#124837]">
            Informations Légales &amp; <span className="text-[#96763f]">CGV</span>
          </h1>
          <div className="w-12 h-px bg-[#bfa36f] my-5" />
          <p className="text-[15px] sm:text-lg text-[#33403b] leading-relaxed">
            Retrouvez l’ensemble des mentions légales, conditions générales de vente et engagements relatifs à la protection de vos données personnelles.
          </p>
        </div>
      </section>

      <section className="max-w-[960px] mx-auto px-5 md:px-8 py-14 pb-24 space-y-10">
        <article
          id="mentions"
          className="scroll-mt-28 bg-white border border-[#e4ded0] rounded-[24px] p-7 sm:p-10"
        >
          <span className="block font-heading text-2xl text-[#96763f] mb-1.5">
            01
          </span>
          <h2 className="font-heading text-2xl font-medium text-[#124837] mb-4">
            Mentions légales
          </h2>
          <div className="space-y-3 text-[15px] text-[#33403b] leading-relaxed">
            <p>
              <strong className="text-[#18221e]">Dénomination :</strong> JoYu Science — Accompagnement individuel, conseil aux entreprises, formations et éditions numériques JOY FOOD®.
            </p>
            <p>
              <strong className="text-[#18221e]">Zones d’intervention :</strong> La Réunion, Île Maurice et accompagnement à distance en visioconférence.
            </p>
            <p>
              <strong className="text-[#18221e]">Contact :</strong> contact@joyuscience.com
            </p>
            <p>
              <strong className="text-[#18221e]">Propriété intellectuelle :</strong> L’ensemble des contenus, méthodes, visuels, logos et ouvrages numériques (dont la marque déposée <strong className="text-[#18221e]">Joy Food®</strong>) sont protégés par le droit d’auteur. Toute reproduction sans autorisation écrite préalable est interdite.
            </p>
          </div>
        </article>

        <article
          id="cgv"
          className="scroll-mt-28 bg-white border border-[#e4ded0] rounded-[24px] p-7 sm:p-10"
        >
          <span className="block font-heading text-2xl text-[#96763f] mb-1.5">
            02
          </span>
          <h2 className="font-heading text-2xl font-medium text-[#124837] mb-4">
            Conditions Générales de Vente (CGV)
          </h2>
          <div className="space-y-3.5 text-[15px] text-[#33403b] leading-relaxed">
            <p>
              <strong className="text-[#18221e]">Produits numériques (iBooks &amp; guides) :</strong> Les prix sont indiqués en euros TTC. Conformément à l’article L221-28 du Code de la consommation, la livraison numérique immédiate après validation du paiement entraîne la renonciation au droit de rétractation.
            </p>
            <p>
              <strong className="text-[#18221e]">Séances individuelles, coachings &amp; ateliers :</strong> Toute séance réservée peut être reportée sans frais jusqu’à 48 heures avant le créneau prévu depuis votre espace personnel ou par message.
            </p>
            <p>
              <strong className="text-[#18221e]">Retraites immersives :</strong> Les retraites incluant une alimentation vivante ou des cures de jus frais font l’objet d’un questionnaire de bien-être préalable. Les accompagnements JoYu Science s’inscrivent dans une démarche de bien-être et de développement personnel et ne se substituent en aucun cas à un suivi médical.
            </p>
            <p>
              <strong className="text-[#18221e]">Solutions Entreprises :</strong> Les tarifs B2B sont exprimés en euros HT et font l’objet d’une convention ou d’un devis personnalisé avant intervention.
            </p>
          </div>
        </article>

        <article
          id="confidentialite"
          className="scroll-mt-28 bg-white border border-[#e4ded0] rounded-[24px] p-7 sm:p-10"
        >
          <span className="block font-heading text-2xl text-[#96763f] mb-1.5">
            03
          </span>
          <h2 className="font-heading text-2xl font-medium text-[#124837] mb-4">
            Politique de confidentialité
          </h2>
          <div className="space-y-3.5 text-[15px] text-[#33403b] leading-relaxed">
            <p>
              <strong className="text-[#18221e]">Données collectées :</strong> Vos coordonnées sont collectées uniquement pour la gestion de votre compte client, le suivi de vos rendez-vous, l’envoi de vos guides numériques et vos confirmations de séance.
            </p>
            <p>
              <strong className="text-[#18221e]">Sécurité des paiements :</strong> Vos coordonnées bancaires ne transitent jamais en clair sur nos serveurs ; les règlements sont traités de manière chiffrée par nos prestataires certifiés Stripe et PayPal.
            </p>
            <p>
              <strong className="text-[#18221e]">Vos droits :</strong> Vous pouvez consulter vos données ou demander la suppression de votre compte à tout moment.
            </p>
          </div>
        </article>
      </section>
    </div>
  );
}
