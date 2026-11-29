import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="bg-gradient-to-br from-[#0f4a38] to-[#0a3528] text-white pt-16 pb-9 border-t border-[#b89961]/40">
      <div className="max-w-[1200px] mx-auto px-5 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-11 border-b border-white/15">
          <div>
            <Link to="/" className="inline-block mb-4">
              <img
                src="/assets/Logo-svg/Logo_footer.svg"
                alt="JoYu Science"
                className="h-12 w-auto max-w-[210px] object-contain"
              />
            </Link>
            <p className="text-sm text-white/90 max-w-[300px] leading-relaxed">
              Développer ses capacités, révéler son potentiel. Pour plus de réussite et de cohésion humaine.
            </p>
          </div>

          <div>
            <h4 className="font-heading text-[#e5cf9e] text-lg font-semibold mb-4">Navigation</h4>
            <ul className="flex flex-col gap-2.5 text-sm text-white/90">
              <li><Link to="/" className="hover:text-[#e5cf9e] transition-colors">Accueil</Link></li>
              <li><Link to="/particuliers" className="hover:text-[#e5cf9e] transition-colors">Univers Particuliers</Link></li>
              <li><Link to="/entreprises" className="hover:text-[#e5cf9e] transition-colors">Univers Entreprises</Link></li>
              <li><Link to="/boutique" className="hover:text-[#e5cf9e] transition-colors">Boutique &amp; Éditions JOY FOOD®</Link></li>
              <li><Link to="/methode" className="hover:text-[#e5cf9e] transition-colors">La méthode JoYu Science</Link></li>
              <li><Link to="/a-propos" className="hover:text-[#e5cf9e] transition-colors">À propos</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-[#e5cf9e] text-lg font-semibold mb-4">Accès directs</h4>
            <ul className="flex flex-col gap-2.5 text-sm text-white/90">
              <li>
                <Link to="/reservation?offer=S%C3%A9ance%20D%C3%A9couverte" className="hover:text-[#e5cf9e] transition-colors">
                  Réserver une séance découverte
                </Link>
              </li>
              <li>
                <Link to="/mon-espace" className="hover:text-[#e5cf9e] transition-colors">
                  Mon espace client
                </Link>
              </li>
              <li>
                <Link to="/particuliers#section-offres-particuliers" className="hover:text-[#e5cf9e] transition-colors">
                  Packages JoYu Coaching
                </Link>
              </li>
              <li>
                <Link to="/boutique" className="hover:text-[#e5cf9e] transition-colors">
                  Retraites La Réunion &amp; Maurice
                </Link>
              </li>
              <li>
                <Link to="/entreprises#section-solutions-b2b" className="hover:text-[#e5cf9e] transition-colors">
                  Formations &amp; Team Building
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-[#e5cf9e] text-lg font-semibold mb-4">Informations</h4>
            <p className="text-sm text-white/90 mb-2.5 leading-relaxed">
              Interventions à La Réunion, à l’Île Maurice et à distance en visioconférence.
            </p>
            <p className="text-sm text-[#e5cf9e] font-semibold mb-3">
              Paiements sécurisés par Carte Bancaire &amp; PayPal.
            </p>
            <Link
              to="/reservation"
              className="inline-block text-xs font-bold uppercase tracking-wider text-white border border-[#e5cf9e]/60 hover:border-[#e5cf9e] px-4 py-2 rounded-full transition-colors"
            >
              Prendre contact &rarr;
            </Link>
          </div>
        </div>

        <div className="pt-6 flex flex-wrap justify-between items-center gap-4 text-xs text-white/85">
          <span>&copy; 2026 JoYu Science. Tous droits réservés.</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/mentions-legales#mentions" className="hover:text-[#e5cf9e] transition-colors">
              Mentions légales
            </Link>
            <span>|</span>
            <Link to="/mentions-legales#cgv" className="hover:text-[#e5cf9e] transition-colors">
              Conditions générales de vente
            </Link>
            <span>|</span>
            <Link to="/mentions-legales#confidentialite" className="hover:text-[#e5cf9e] transition-colors">
              Politique de confidentialité
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}