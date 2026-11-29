import { useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, Plus, Minus, Trash2, ArrowRight } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

interface CartDrawerProps {
  compact?: boolean;
}

export function CartDrawer({ compact = false }: CartDrawerProps) {
  const [open, setOpen] = useState(false);
  const { items, totalCount, totalAmount, updateQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();

  const requiresAccount = items.some((i) => i.requiresAccount);
  const checkoutTarget =
    requiresAccount && !user
      ? `/connexion?redirect=${encodeURIComponent("/paiement")}`
      : "/paiement";

  const basketLabel =
    totalCount === 0
      ? "Votre panier est vide"
      : `Votre panier (${totalCount} article${totalCount > 1 ? "s" : ""})`;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        title={basketLabel}
        aria-label={basketLabel}
        className={`group relative ${
          compact ? "w-10 h-10" : "w-10.5 h-10.5"
        } rounded-full border border-[#dfd9ca] bg-[#fbf9f4] text-[#0f4a38] inline-flex items-center justify-center hover:border-[#b89961] hover:bg-white shadow-xs transition-all shrink-0 cursor-pointer`}
      >
        <svg
          className="w-[18px] h-[18px] transition-transform duration-200 group-hover:scale-105"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 8.5h14l-.9 10.2a2 2 0 0 1-2 1.8H7.9a2 2 0 0 1-2-1.8L5 8.5Z" />
          <path d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7" />
          <circle cx="12" cy="14" r="1" fill="#9e7d43" stroke="none" />
        </svg>

        {totalCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#9e7d43] text-white text-[11px] font-bold inline-flex items-center justify-center border-2 border-white shadow-xs">
            {totalCount}
          </span>
        )}
      </SheetTrigger>

      <SheetContent
        side="right"
        className="w-full sm:w-[400px] bg-white border-l border-[#dfd9ca] flex flex-col justify-between p-6"
      >
        <div className="flex flex-col flex-1 min-h-0">
          <SheetHeader className="pb-4 border-b border-[#dfd9ca] text-left">
            <div className="flex items-center justify-between pr-6">
              <SheetTitle className="font-heading text-xl text-[#0f4a38] flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#9e7d43]" />
                Votre panier {totalCount > 0 && `(${totalCount})`}
              </SheetTitle>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-semibold text-[#52605b] hover:text-red-700 underline cursor-pointer"
                >
                  Vider
                </button>
              )}
            </div>
          </SheetHeader>

          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 space-y-3">
              <span className="w-13 h-13 rounded-2xl bg-[#fbf9f4] border border-[#dfd9ca] text-[#9e7d43] inline-flex items-center justify-center">
                <ShoppingBag className="w-6 h-6" />
              </span>
              <p className="font-heading text-lg font-semibold text-[#0f4a38]">
                Votre panier est vide
              </p>
              <p className="text-xs text-[#52605b] leading-relaxed max-w-[270px]">
                Ajoutez un iBook <strong>Joy Food®</strong> ou une ressource numérique depuis la boutique pour commencer.
              </p>
              <Link
                to="/boutique"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex items-center justify-center bg-[#0f4a38] text-white font-bold text-xs px-5 py-2.5 rounded-full border border-[#b89961]"
              >
                Voir la boutique &rarr;
              </Link>
            </div>
          ) : (
            <ul className="flex-1 overflow-y-auto divide-y divide-[#dfd9ca] my-2 pr-1">
              {items.map((item) => (
                <li key={item.id} className="py-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-14 h-14 rounded-xl object-cover border border-[#dfd9ca] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <h4 className="font-heading text-sm font-bold text-[#141f1b] leading-snug">
                        {item.title}
                      </h4>
                      <span className="block text-xs text-[#52605b] mt-0.5">
                        {item.price.toFixed(2).replace(".", ",")} € / unité
                      </span>

                      <div className="mt-2 inline-flex items-center border border-[#dfd9ca] rounded-full bg-[#fbf9f4]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label="Diminuer"
                          className="p-1.5 text-[#141f1b] hover:text-[#0f4a38] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          aria-label="Augmenter"
                          className="p-1.5 text-[#141f1b] hover:text-[#0f4a38] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between gap-2 shrink-0">
                    <span className="font-heading text-base font-bold text-[#0f4a38]">
                      {(item.price * item.quantity).toFixed(2).replace(".", ",")} €
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Retirer"
                      className="text-[#52605b] hover:text-red-700 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pied de la popup panier avec le bouton Payer */}
        {items.length > 0 && (
          <div className="pt-4 border-t border-[#dfd9ca] space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-bold text-[#141f1b]">Total TTC</span>
              <span className="font-heading text-2xl font-bold text-[#0f4a38]">
                {totalAmount.toFixed(2).replace(".", ",")} €
              </span>
            </div>

            <Link
              to={checkoutTarget}
              onClick={() => setOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-sm py-3.5 px-6 rounded-full border border-[#b89961] shadow-md transition-all"
            >
              <span>Payer</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}