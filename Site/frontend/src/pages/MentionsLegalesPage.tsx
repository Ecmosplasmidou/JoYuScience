export function MentionsLegalesPage() {
  return (
    <div>
      <section className="bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white border-b border-[#dfd9ca] py-14">
        <div className="max-w-[1000px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
            Cadre Réglementaire &amp; Transparence
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[#0f4a38]">
            Informations Légales &amp; <span className="text-[#9e7d43]">CGV</span>
          </h1>
          <div className="w-14 h-0.5 bg-[#b89961] rounded-full my-5" />
          <p className="text-sm sm:text-base text-[#2f3b37]">
            Retrouvez l’ensemble des mentions légales, conditions générales de vente et engagements relatifs à la protection de vos données personnelles.
          </p>
        </div>
      </section>

      <section className="max-w-[1000px] mx-auto px-5 md:px-8 py-14 pb-24 space-y-12">
        <article id="mentions" className="scroll-mt-28 bg-white border border-[#dfd9ca] rounded-[22px] p-7 sm:p-9 shadow-xs">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#9e7d43] mb-1.5">
            01 • Éditeur du site
          </span>
          <h2 className="font-heading text-2xl font-semibold text-[#0f4a38] mb-4">
            Mentions légales
          </h2>
          <div className="space-y-2.5 text-sm text-[#141f1b] leading-relaxed">
            <p>
              <strong>Dénomination :</strong> JoYu Science — Accompagnement individuel, conseil aux entreprises, formations et éditions numériques JOY FOOD®.
            </p>
            <p>
              <strong>Zones d’intervention :</strong> La Réunion, Île Maurice et accompagnement international à distance en visioconférence.
            </p>
            <p>
              <strong>Contact :</strong> contact@joyuscience.com
            </p>
            <p>
              <strong>Propriété intellectuelle :</strong> L’ensemble des contenus, méthodes, visuels, logos et ouvrages numériques (dont la marque déposée <strong>Joy Food®</strong>) sont protégés par le droit d’auteur. Toute reproduction sans autorisation écrite préalable est interdite.
            </p>
          </div>
        </article>

        <article id="cgv" className="scroll-mt-28 bg-white border border-[#dfd9ca] rounded-[22px] p-7 sm:p-9 shadow-xs">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#9e7d43] mb-1.5">
            02 • Modalités de réservation &amp; règlement
          </span>
          <h2 className="font-heading text-2xl font-semibold text-[#0f4a38] mb-4">
            Conditions Générales de Vente (CGV)
          </h2>
          <div className="space-y-3 text-sm text-[#141f1b] leading-relaxed">
            <p>
              <strong>Produits numériques (iBooks &amp; guides) :</strong> Les prix sont indiqués en euros TTC. Conformément à l’article L221-28 du Code de la consommation, la livraison numérique immédiate après validation du paiement entraîne la renonciation au droit de rétractation.
            </p>
            <p>
              <strong>Séances individuelles, coachings &amp; ateliers :</strong> Toute séance réservée peut être reportée sans frais jusqu’à 48 heures avant le créneau prévu depuis votre espace personnel ou par message.
            </p>
            <p>
              <strong>Retraites immersives :</strong> Les retraites incluant une alimentation vivante ou des cures de jus frais font l’objet d’un questionnaire de santé préalable. Les accompagnements JoYu Science s’inscrivent dans une démarche de bien-être et de développement personnel et ne se substituent en aucun cas à un suivi médical.
            </p>
            <p>
              <strong>Solutions Entreprises :</strong> Les tarifs B2B sont exprimés en euros HT et font l’objet d’une convention ou d’un devis personnalisé avant intervention.
            </p>
          </div>
        </article>

        <article id="confidentialite" className="scroll-mt-28 bg-white border border-[#dfd9ca] rounded-[22px] p-7 sm:p-9 shadow-xs">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#9e7d43] mb-1.5">
            03 • Protection des données (RGPD)
          </span>
          <h2 className="font-heading text-2xl font-semibold text-[#0f4a38] mb-4">
            Politique de confidentialité
          </h2>
          <div className="space-y-3 text-sm text-[#141f1b] leading-relaxed">
            <p>
              <strong>Données collectées :</strong> Vos nom, prénom, adresse e-mail et numéro de téléphone mobile sont collectés uniquement pour la gestion de votre compte client, le suivi de vos rendez-vous, l’envoi de vos guides numériques et l’acheminement de vos rappels de séance par e-mail et SMS.
            </p>
            <p>
              <strong>Sécurité des paiements :</strong> Vos coordonnées bancaires ne transitent jamais en clair sur nos serveurs ; les règlements sont traités de manière chiffrée par nos prestataires certifiés <strong>Stripe</strong> et <strong>PayPal</strong>.
            </p>
            <p>
              <strong>Vos droits :</strong> Vous pouvez consulter vos données ou supprimer définitivement votre compte à tout moment directement depuis votre <strong>Espace Personnel</strong> (« Se désinscrire »).
            </p>
          </div>
        </article>
      </section>
    </div>
  );
}