import { Link } from "react-router-dom";
import { ShoppingBag, Plus, Minus, Trash2, ArrowRight, Sparkles } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export function PanierPage() {
  const { items, totalCount, totalAmount, updateQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();

  const requiresAccount = items.some((i) => i.requiresAccount);
  const checkoutTarget =
    requiresAccount && !user
      ? `/connexion?redirect=${encodeURIComponent("/reservation")}`
      : "/reservation";

  return (
    <div>
      {/* BANNIÈRE PANIER */}
      <section className="bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white border-b border-[#dfd9ca] py-14">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-bold tracking-[0.18em] uppercase text-[#9e7d43] mb-2">
            Sélection &amp; Commande
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[#0f4a38]">
            Votre <span className="text-[#9e7d43]">panier</span>
          </h1>
          <div className="w-14 h-0.5 bg-[#b89961] rounded-full my-5" />
          <p className="text-sm sm:text-base text-[#2f3b37]">
            {totalCount === 0
              ? "Votre panier est actuellement vide."
              : `Vous avez ${totalCount} article${totalCount > 1 ? "s" : ""} dans votre sélection.`}
          </p>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-5 md:px-8 py-12 pb-24">
        {items.length === 0 ? (
          <div className="bg-[#fbf9f4] border border-dashed border-[#b89961] rounded-[26px] p-10 sm:p-14 text-center max-w-[600px] mx-auto space-y-4">
            <span className="w-14 h-14 rounded-2xl bg-white border border-[#dfd9ca] text-[#9e7d43] inline-flex items-center justify-center mx-auto shadow-xs">
              <ShoppingBag className="w-6 h-6" />
            </span>
            <h2 className="font-heading text-2xl font-semibold text-[#0f4a38]">
              Votre panier est vide
            </h2>
            <p className="text-sm text-[#52605b] leading-relaxed">
              Parcourez nos éditions numériques <strong>Joy Food®</strong> ou réservez un accompagnement individuel depuis notre catalogue.
            </p>
            <div className="pt-2">
              <Link
                to="/boutique"
                className="inline-flex items-center justify-center bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-sm px-7 py-3.5 rounded-full border border-[#b89961] shadow-md transition-all"
              >
                Découvrir la boutique &rarr;
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_0.95fr] gap-8 items-start">
            {/* Liste des articles */}
            <div className="bg-white border border-[#dfd9ca] rounded-[24px] p-6 sm:p-7 shadow-sm">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#dfd9ca]">
                <h2 className="font-heading text-xl font-semibold text-[#0f4a38]">
                  Articles sélectionnés ({totalCount})
                </h2>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-semibold text-[#52605b] hover:text-red-700 underline cursor-pointer"
                >
                  Vider le panier
                </button>
              </div>

              <ul className="divide-y divide-[#dfd9ca]">
                {items.map((item) => (
                  <li key={item.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-16 h-16 rounded-2xl object-cover border border-[#dfd9ca] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="font-heading text-base sm:text-lg font-bold text-[#141f1b] truncate">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#52605b] mt-0.5">
                          {item.price.toFixed(2).replace(".", ",")} € {item.priceNote}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="inline-flex items-center border border-[#dfd9ca] rounded-full bg-[#fbf9f4]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label="Diminuer la quantité"
                          className="p-2 text-[#141f1b] hover:text-[#0f4a38] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-sm font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          aria-label="Augmenter la quantité"
                          className="p-2 text-[#141f1b] hover:text-[#0f4a38] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="font-heading text-lg font-bold text-[#0f4a38] min-w-[78px] text-right">
                        {(item.price * item.quantity).toFixed(2).replace(".", ",")} €
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label="Supprimer l'article"
                        className="text-[#52605b] hover:text-red-700 p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-5 pt-4 border-t border-[#dfd9ca]">
                <Link
                  to="/boutique"
                  className="text-xs sm:text-sm font-bold text-[#0f4a38] hover:text-[#9e7d43] transition-colors"
                >
                  &larr; Continuer mes achats dans la boutique
                </Link>
              </div>
            </div>

            {/* Récapitulatif et passage au paiement */}
            <div className="bg-gradient-to-br from-[#fdfcf9] to-[#f7f4ec] border border-[#dfd9ca] rounded-[24px] p-6 sm:p-7 shadow-sm space-y-5">
              <h2 className="font-heading text-xl font-semibold text-[#0f4a38]">
                Récapitulatif
              </h2>

              <div className="space-y-2.5 text-sm border-b border-[#dfd9ca] pb-4">
                <div className="flex justify-between text-[#2f3b37]">
                  <span>Sous-total ({totalCount} article{totalCount > 1 ? "s" : ""})</span>
                  <span className="font-semibold">{totalAmount.toFixed(2).replace(".", ",")} €</span>
                </div>
                <div className="flex justify-between text-[#2f3b37]">
                  <span>Livraison numérique</span>
                  <span className="font-semibold text-[#0f4a38]">Immédiate • Offerte</span>
                </div>
              </div>

              <div className="flex justify-between items-baseline">
                <span className="font-bold text-base text-[#141f1b]">Total TTC</span>
                <span className="font-heading text-3xl font-bold text-[#0f4a38]">
                  {totalAmount.toFixed(2).replace(".", ",")} €
                </span>
              </div>

              <div className="bg-white border border-[#dfd9ca] rounded-2xl p-3.5 text-xs text-[#2f3b37] flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-[#9e7d43] shrink-0 mt-0.5" />
                <span>
                  Règlement sécurisé par <strong>Carte Bancaire</strong> ou <strong>PayPal</strong> à l’étape suivante.
                </span>
              </div>

              <Link
                to={checkoutTarget}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-sm px-6 py-4 rounded-full border border-[#b89961] shadow-lg transition-all"
              >
                <span>Passer au paiement</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}