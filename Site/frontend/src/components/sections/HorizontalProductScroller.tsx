import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function HorizontalProductScroller({
  children,
  variant = "green",
}: {
  children: ReactNode;
  variant?: "green" | "plum";
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = scrollerRef.current;
    if (!el) return;

    const handleResize = () => updateScrollButtons();
    window.addEventListener("resize", handleResize);
    el.addEventListener("scroll", updateScrollButtons, { passive: true });

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollButtons)
        : null;
    observer?.observe(el);

    return () => {
      window.removeEventListener("resize", handleResize);
      el.removeEventListener("scroll", updateScrollButtons);
      observer?.disconnect();
    };
  }, [updateScrollButtons, children]);

  const scrollByAmount = (direction: "left" | "right") => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, Math.round(el.clientWidth * 0.78));
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  const isPlum = variant === "plum";
  const btnHoverClass = isPlum
    ? "hover:border-[#463256] hover:text-[#463256]"
    : "hover:border-[#124837] hover:text-[#124837]";

  return (
    <div className="relative">
      {/* Contrôles de défilement discrets sur desktop */}
      {(canScrollLeft || canScrollRight) && (
        <div className="hidden md:flex items-center justify-end gap-2 mb-4">
          <button
            type="button"
            onClick={() => scrollByAmount("left")}
            disabled={!canScrollLeft}
            aria-label="Faire défiler vers la gauche"
            className={`w-10 h-10 rounded-full bg-white border border-[#dcd5c5] text-[#24302c] inline-flex items-center justify-center transition-colors shadow-xs disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${btnHoverClass}`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount("right")}
            disabled={!canScrollRight}
            aria-label="Faire défiler vers la droite"
            className={`w-10 h-10 rounded-full bg-white border border-[#dcd5c5] text-[#24302c] inline-flex items-center justify-center transition-colors shadow-xs disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${btnHoverClass}`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Piste horizontale sur une seule ligne */}
      <div
        ref={scrollerRef}
        className="flex flex-nowrap gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-4 -mx-1 px-1"
      >
        {children}
      </div>
    </div>
  );
}
