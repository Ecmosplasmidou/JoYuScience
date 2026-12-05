import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Minus, Trash2 } from "lucide-react";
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
        } rounded-full border border-[#dcd5c5] bg-white text-[#124837] inline-flex items-center justify-center hover:border-[#bfa36f] transition-all shrink-0 cursor-pointer`}
      >
        <svg
          className="w-[18px] h-[18px]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 8.5h14l-.9 10.2a2 2 0 0 1-2 1.8H7.9a2 2 0 0 1-2-1.8L5 8.5Z" />
          <path d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7" />
        </svg>

        {totalCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#96763f] text-white text-[11px] font-bold inline-flex items-center justify-center border-2 border-white">
            {totalCount}
          </span>
        )}
      </SheetTrigger>

      <SheetContent
        side="right"
        className="w-full sm:w-[420px] bg-[#fcfbf8] border-l border-[#e4ded0] flex flex-col justify-between p-6"
      >
        <div className="flex flex-col flex-1 min-h-0">
          <SheetHeader className="pb-4 border-b border-[#e4ded0] text-left">
            <div className="flex items-center justify-between pr-6">
              <SheetTitle className="font-heading text-2xl text-[#124837]">
                Votre panier {totalCount > 0 && `(${totalCount})`}
              </SheetTitle>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-sm font-medium text-[#5b6963] hover:text-[#9b2c2c] underline cursor-pointer"
                >
                  Vider
                </button>
              )}
            </div>
          </SheetHeader>

          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 space-y-4">
              <p className="font-heading text-xl font-medium text-[#124837]">
                Votre panier est vide
              </p>
              <p className="text-[15px] text-[#5b6963] leading-relaxed max-w-[290px]">
                Découvrez nos éditions numériques Joy Food® accessibles en téléchargement immédiat.
              </p>
              <Link
                to="/boutique"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-sm px-6 py-3 rounded-full"
              >
                Parcourir la boutique
              </Link>
            </div>
          ) : (
            <ul className="flex-1 overflow-y-auto divide-y divide-[#e4ded0] my-2 pr-1">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="py-4 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-15 h-15 rounded-xl object-cover border border-[#e4ded0] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <h4 className="font-heading text-base font-semibold text-[#18221e] leading-snug">
                        {item.title}
                      </h4>
                      <span className="block text-sm text-[#5b6963] mt-0.5">
                        {item.price.toFixed(2).replace(".", ",")} € / unité
                      </span>

                      <div className="mt-2.5 inline-flex items-center border border-[#dcd5c5] rounded-full bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label="Diminuer"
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
                          aria-label="Augmenter"
                          className="p-2 text-[#18221e] hover:text-[#124837] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between gap-2 shrink-0">
                    <span className="font-heading text-lg font-semibold text-[#124837]">
                      {(item.price * item.quantity).toFixed(2).replace(".", ",")} €
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Retirer"
                      className="text-[#5b6963] hover:text-[#9b2c2c] p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="pt-5 border-t border-[#e4ded0] space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-base font-semibold text-[#18221e]">
                Total TTC
              </span>
              <span className="font-heading text-2xl font-semibold text-[#124837]">
                {totalAmount.toFixed(2).replace(".", ",")} €
              </span>
            </div>

            <Link
              to={checkoutTarget}
              onClick={() => setOpen(false)}
              className="w-full inline-flex items-center justify-center bg-[#124837] hover:bg-[#0b3326] text-white font-semibold text-[15px] py-3.5 px-6 rounded-full transition-colors"
            >
              Finaliser ma commande &rarr;
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
