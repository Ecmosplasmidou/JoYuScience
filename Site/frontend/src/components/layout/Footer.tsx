import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function Footer() {
  const { user } = useAuth();
  return (
    <footer className="bg-[#0e392b] text-white pt-16 pb-10 border-t border-[#bfa36f]/30">
      <div className="max-w-[1200px] mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/12">
          <div>
            <Link to="/" className="inline-block mb-4">
              <img
                src="/assets/Logo-svg/Logo_footer.svg"
                alt="JoYu Science"
                className="h-12 w-auto max-w-[210px] object-contain"
              />
            </Link>
            <p className="text-[15px] text-white/85 max-w-[300px] leading-relaxed">
              Accompagnement humain intégratif : neurosciences appliquées, pratiques neurocorporelles et leadership durable.
            </p>
          </div>

          <div>
            <h4 className="font-heading text-[#ead9b5] text-lg font-medium mb-4">
              Navigation
            </h4>
            <ul className="flex flex-col gap-2.5 text-[15px] text-white/85">
              <li>
                <Link to="/" className="hover:text-[#ead9b5] transition-colors">
                  Accueil
                </Link>
              </li>
              <li>
                <Link to="/particuliers" className="hover:text-[#ead9b5] transition-colors">
                  Accompagnements Particuliers
                </Link>
              </li>
              <li>
                <Link to="/entreprises" className="hover:text-[#ead9b5] transition-colors">
                  Solutions Entreprises
                </Link>
              </li>
              <li>
                <Link to="/boutique" className="hover:text-[#ead9b5] transition-colors">
                  Boutique &amp; Guides Joy Food®
                </Link>
              </li>
              <li>
                <Link to="/methode" className="hover:text-[#ead9b5] transition-colors">
                  La méthode JoYu Science
                </Link>
              </li>
              <li>
                <Link to="/a-propos" className="hover:text-[#ead9b5] transition-colors">
                  À propos
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-[#ead9b5] text-lg font-medium mb-4">
              Accès rapides
            </h4>
            <ul className="flex flex-col gap-2.5 text-[15px] text-white/85">
              <li>
                <Link
                  to="/boutique/seance-decouverte"
                  className="hover:text-[#ead9b5] transition-colors"
                >
                  Séance découverte (Particuliers)
                </Link>
              </li>
              <li>
                <Link
                  to="/boutique/retraite-joyu-reset"
                  className="hover:text-[#ead9b5] transition-colors"
                >
                  Retraites immersives 7 jours
                </Link>
              </li>
              <li>
                <Link
                  to="/boutique/ibook-joy-food-50-clés"
                  className="hover:text-[#ead9b5] transition-colors"
                >
                  iBook 50 Clés Santé Joy Food®
                </Link>
              </li>
              <li>
                <Link
                  to="/demande-devis"
                  className="hover:text-[#ead9b5] transition-colors"
                >
                  Demander un devis Entreprise
                </Link>
              </li>
              <li>
                {user ? (
                  <Link
                    to="/mon-espace"
                    className="hover:text-[#ead9b5] transition-colors"
                  >
                    Mon espace client
                  </Link>
                ) : (
                  <Link
                    to="/connexion?universe=particulier&mode=register"
                    className="inline-block mt-1 text-sm font-semibold text-[#18221e] bg-[#ead9b5] hover:bg-white px-5 py-2 rounded-full transition-colors"
                  >
                    Inscription
                  </Link>
                )}
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-[#ead9b5] text-lg font-medium mb-4">
              Lieu &amp; Modalités
            </h4>
            <p className="text-[15px] text-white/85 mb-3 leading-relaxed">
              Séances à La Réunion, à l’Île Maurice et à distance en visioconférence.
            </p>
            <p className="text-sm text-[#ead9b5] mb-5">
              Règlement sécurisé par Carte Bancaire.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/reservation"
                className="inline-block text-sm font-semibold text-[#18221e] bg-[#ead9b5] hover:bg-white px-5 py-2.5 rounded-full transition-colors"
              >
                Prendre rendez-vous
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-7 flex flex-wrap justify-between items-center gap-4 text-sm text-white/75">
          <span>&copy; 2026 JoYu Science. Tous droits réservés.</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/mentions-legales#mentions"
              className="hover:text-[#ead9b5] transition-colors"
            >
              Mentions légales
            </Link>
            <Link
              to="/mentions-legales#cgv"
              className="hover:text-[#ead9b5] transition-colors"
            >
              CGV
            </Link>
            <Link
              to="/mentions-legales#confidentialite"
              className="hover:text-[#ead9b5] transition-colors"
            >
              Confidentialité
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
