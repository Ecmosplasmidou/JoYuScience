import { Link } from "react-router-dom";
import { Plus, Minus, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export function PanierPage() {
  const {
    items,
    totalCount,
    totalAmount,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { user } = useAuth();

  const requiresAccount = items.some((i) => i.requiresAccount);
  const checkoutTarget =
    requiresAccount && !user
      ? `/connexion?redirect=${encodeURIComponent("/paiement")}`
      : "/paiement";

  return (
    <div>
      <section className="bg-[#faf8f3] border-b border-[#e4ded0] py-14">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8">
          <span className="block text-xs font-semibold tracking-[0.18em] uppercase text-[#96763f] mb-2">
            Sélection &amp; Commande
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium text-[#124837]">
            Votre <span className="text-[#96763f]">panier</span>
          </h1>
          <div className="w-12 h-px bg-[#bfa36f] my-5" />
          <p className="text-[15px] sm:text-lg text-[#33403b]">
            {totalCount === 0
              ? "Votre panier est actuellement vide."
              : `Vous avez ${totalCount} article${
                  totalCount > 1 ? "s" : ""
                } dans votre sélection.`}
          </p>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-5 md:px-8 py-12 pb-24">
        {items.length === 0 ? (
          <div className="bg-white border border-[#e4ded0] rounded-[26px] p-10 sm:p-14 text-center max-w-[580px] mx-auto space-y-4">
            <h2 className="font-heading text-2xl font-medium text-[#124837]">
              Votre panier est vide
            </h2>
            <p className="text-[15px] text-[#5b6963] leading-relaxed">
              Parcourez nos éditions numériques Joy Food® ou découvrez nos accompagnements individuels depuis la boutique.
            </p>
            <div className="pt-2">
              <Link
                to="/boutique"
                className="inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] px-7 py-3.5 rounded-full transition-colors"
              >
                Découvrir la boutique &rarr;
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_0.95fr] gap-8 items-start">
            <div className="bg-white border border-[#e4ded0] rounded-[24px] p-6 sm:p-8 shadow-xs">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#efeae0]">
                <h2 className="font-heading text-2xl font-medium text-[#124837]">
                  Articles sélectionnés ({totalCount})
                </h2>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-sm font-medium text-[#5b6963] hover:text-[#9b2c2c] underline cursor-pointer"
                >
                  Vider le panier
                </button>
              </div>

              <ul className="divide-y divide-[#efeae0]">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-16 h-16 rounded-2xl object-cover border border-[#e4ded0] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="font-heading text-lg font-medium text-[#18221e] truncate">
                          {item.title}
                        </h3>
                        <p className="text-sm text-[#5b6963] mt-0.5">
                          {item.price.toFixed(2).replace(".", ",")} €{" "}
                          {item.priceNote}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="inline-flex items-center border border-[#dcd5c5] rounded-full bg-[#faf8f3]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label="Diminuer la quantité"
                          className="p-2 text-[#18221e] hover:text-[#124837] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          aria-label="Augmenter la quantité"
                          className="p-2 text-[#18221e] hover:text-[#124837] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="font-heading text-xl font-semibold text-[#124837] min-w-[82px] text-right">
                        {(item.price * item.quantity)
                          .toFixed(2)
                          .replace(".", ",")}{" "}
                        €
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label="Supprimer l'article"
                        className="text-[#5b6963] hover:text-[#9b2c2c] p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-5 pt-4 border-t border-[#efeae0]">
                <Link
                  to="/boutique"
                  className="text-sm font-semibold text-[#124837] hover:text-[#96763f] transition-colors"
                >
                  &larr; Continuer mes achats dans la boutique
                </Link>
              </div>
            </div>

            <div className="bg-[#faf8f3] border border-[#e4ded0] rounded-[24px] p-6 sm:p-8 space-y-5">
              <h2 className="font-heading text-2xl font-medium text-[#124837]">
                Récapitulatif
              </h2>

              <div className="space-y-2.5 text-[15px] border-b border-[#e4ded0] pb-4">
                <div className="flex justify-between text-[#33403b]">
                  <span>
                    Sous-total ({totalCount} article{totalCount > 1 ? "s" : ""})
                  </span>
                  <span className="font-semibold">
                    {totalAmount.toFixed(2).replace(".", ",")} €
                  </span>
                </div>
                <div className="flex justify-between text-[#33403b]">
                  <span>Livraison numérique</span>
                  <span className="font-semibold text-[#124837]">
                    Immédiate • Offerte
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-baseline">
                <span className="font-semibold text-base text-[#18221e]">
                  Total TTC
                </span>
                <span className="font-heading text-3xl font-semibold text-[#124837]">
                  {totalAmount.toFixed(2).replace(".", ",")} €
                </span>
              </div>

              <p className="text-sm text-[#5b6963] leading-relaxed">
                Règlement sécurisé par Carte Bancaire ou PayPal à l’étape suivante.
              </p>

              <Link
                to={checkoutTarget}
                className="w-full inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-base px-6 py-4 rounded-full transition-colors"
              >
                Passer au règlement &rarr;
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
