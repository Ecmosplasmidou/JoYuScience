import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";

export function MonEspacePage() {
  const { user, profile, loading, logout } = useAuth();
  const [bookings, setBookings] = useState<Array<Record<string, any>>>([]);
  const [purchases, setPurchases] = useState<Array<Record<string, any>>>([]);
  const [quotes, setQuotes] = useState<Array<Record<string, any>>>([]);

  const isEntreprise =
    profile?.role === "entreprise" || profile?.role === "admin";

  useEffect(() => {
    if (!user) return;

    const unsubBook = onSnapshot(
      query(
        collection(db, "bookings"),
        where("userId", "==", user.uid),
        orderBy("createdAt", "desc")
      ),
      (snap) => setBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {}
    );

    const unsubPurch = onSnapshot(
      query(
        collection(db, "purchases"),
        where("userId", "==", user.uid),
        orderBy("createdAt", "desc")
      ),
      (snap) => setPurchases(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {}
    );

    const unsubQuotes = onSnapshot(
      query(
        collection(db, "b2b_quotes"),
        where("userId", "==", user.uid),
        orderBy("createdAt", "desc")
      ),
      (snap) => setQuotes(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {}
    );

    return () => {
      unsubBook();
      unsubPurch();
      unsubQuotes();
    };
  }, [user]);

  if (loading) {
    return (
      <div className="py-20 text-center text-[15px] text-[#5b6963]">
        Chargement de votre espace...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/connexion?redirect=/mon-espace" replace />;
  }

  return (
    <div>
      <section
        className={`py-14 border-b ${
          isEntreprise
            ? "bg-[#f8f6fb] border-[#e2d9ea]"
            : "bg-[#faf8f3] border-[#e4ded0]"
        }`}
      >
        <div className="max-w-[1100px] mx-auto px-5 md:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span
              className={`block text-xs font-semibold tracking-[0.18em] uppercase mb-2 ${
                isEntreprise ? "text-[#463256]" : "text-[#96763f]"
              }`}
            >
              {isEntreprise ? "Espace Entreprise (B2B)" : "Espace Personnel"}
            </span>
            <h1
              className={`font-heading text-3xl sm:text-4xl font-medium ${
                isEntreprise ? "text-[#463256]" : "text-[#124837]"
              }`}
            >
              {isEntreprise && profile?.companyName
                ? profile.companyName
                : profile?.fullName || "Mon espace"}
            </h1>
            <p className="text-[15px] text-[#5b6963] mt-1.5">
              Contact : <strong className="text-[#18221e]">{profile?.fullName}</strong> •{" "}
              {profile?.email}
              {isEntreprise && profile?.siret
                ? ` • SIRET : ${profile.siret}`
                : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="px-5 py-2.5 rounded-full border border-[#dcd5c5] bg-white hover:bg-[#f5f1e8] text-sm font-semibold text-[#18221e] self-start sm:self-center cursor-pointer"
          >
            Se déconnecter
          </button>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-5 md:px-8 py-12 pb-24 space-y-10">
        {isEntreprise ? (
          <>
            <div className="bg-[#f8f6fb] border border-[#e2d9ea] rounded-2xl p-5 text-[15px] text-[#33403b]">
              <strong className="text-[#463256]">Suivi de vos demandes :</strong>{" "}
              tous vos devis et confirmations sont adressés à{" "}
              <strong>{profile?.email}</strong>.
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="font-heading text-2xl font-medium text-[#463256]">
                  Mes demandes de devis &amp; interventions ({quotes.length})
                </h2>
                <Link
                  to="/demande-devis"
                  className="px-5 py-2.5 rounded-full bg-[#463256] hover:bg-[#332340] text-white text-sm font-semibold transition-colors"
                >
                  Nouvelle demande de devis &rarr;
                </Link>
              </div>

              {quotes.length === 0 ? (
                <div className="bg-white border border-[#e4ded0] rounded-2xl p-8 text-[15px] text-[#5b6963]">
                  Aucun devis enregistré pour le moment.{" "}
                  <Link
                    to="/demande-devis"
                    className="text-[#463256] font-semibold underline"
                  >
                    Demander un devis sur mesure &rarr;
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {quotes.map((q) => (
                    <div
                      key={q.id}
                      className="bg-white border border-[#e4ded0] rounded-2xl p-6 space-y-3 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efeae0] pb-3.5">
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap mb-1">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#463256]">
                              Réf. {q.quoteNumber} • {q.slotLabel}
                            </span>
                            <span
                              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                q.status === "accepted" ||
                                q.status === "confirmed"
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : q.status === "rejected"
                                  ? "bg-red-50 text-red-800 border border-red-200"
                                  : "bg-amber-50 text-amber-900 border border-amber-200"
                              }`}
                            >
                              {q.status === "accepted" ||
                              q.status === "confirmed"
                                ? "Accepté & Planifié"
                                : q.status === "rejected"
                                ? "Dates non disponibles"
                                : "En attente de validation"}
                            </span>
                          </div>
                          <h3 className="font-heading text-xl font-medium text-[#18221e]">
                            {q.items?.[0]?.title || "Programme Entreprise"}
                          </h3>
                        </div>
                        <span className="font-heading text-xl font-semibold text-[#463256]">
                          {q.estimatedTotalHT > 0
                            ? `${q.estimatedTotalHT} € HT`
                            : "Sur devis"}
                        </span>
                      </div>

                      <div className="text-sm text-[#5b6963]">
                        Responsable :{" "}
                        <strong className="text-[#18221e]">
                          {q.contactName ||
                            `${q.orderer?.firstName || ""} ${
                              q.orderer?.lastName || ""
                            }`.trim()}
                        </strong>{" "}
                        ({q.orderer?.email})
                        {q.participantsCount
                          ? ` • ${q.participantsCount} participant(s)`
                          : ""}
                      </div>

                      {q.objectivesMessage && (
                        <div className="bg-[#faf8f3] rounded-xl p-4 text-sm text-[#33403b] leading-relaxed">
                          {q.objectivesMessage}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            <div className="bg-white border border-[#e4ded0] rounded-[24px] p-7 shadow-xs space-y-4">
              <h2 className="font-heading text-2xl font-medium text-[#124837]">
                Mes rendez-vous ({bookings.length})
              </h2>
              {bookings.length === 0 ? (
                <p className="text-[15px] text-[#5b6963]">
                  Aucune séance réservée pour le moment.{" "}
                  <Link
                    to="/reservation"
                    className="text-[#124837] font-semibold underline"
                  >
                    Réserver une séance &rarr;
                  </Link>
                </p>
              ) : (
                <ul className="divide-y divide-[#efeae0] text-[15px]">
                  {bookings.map((b) => (
                    <li
                      key={b.id}
                      className="py-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <strong className="block text-[#18221e]">
                          {b.offerTitle}
                        </strong>
                        <span className="text-sm text-[#5b6963]">
                          {b.slotLabel} — {b.amount} €
                        </span>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                          b.status === "accepted" || b.status === "confirmed"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : b.status === "rejected"
                            ? "bg-red-50 text-red-800 border border-red-200"
                            : "bg-amber-50 text-amber-900 border border-amber-200"
                        }`}
                      >
                        {b.status === "accepted" || b.status === "confirmed"
                          ? "Confirmé"
                          : b.status === "rejected"
                          ? "Refusé"
                          : "En attente"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-[#e4ded0] rounded-[24px] p-7 shadow-xs space-y-4">
              <h2 className="font-heading text-2xl font-medium text-[#124837]">
                Mes guides numériques ({purchases.length})
              </h2>
              {purchases.length === 0 ? (
                <p className="text-[15px] text-[#5b6963]">
                  Aucun guide commandé pour le moment.{" "}
                  <Link
                    to="/boutique?filter=sans-compte"
                    className="text-[#124837] font-semibold underline"
                  >
                    Découvrir nos éditions Joy Food® &rarr;
                  </Link>
                </p>
              ) : (
                <ul className="divide-y divide-[#efeae0] text-[15px]">
                  {purchases.map((p) => (
                    <li
                      key={p.id}
                      className="py-3.5 flex items-center justify-between gap-3"
                    >
                      <span className="font-medium text-[#18221e]">
                        {p.productTitle}
                      </span>
                      <span className="text-sm font-semibold text-[#124837] shrink-0">
                        {p.amount} €
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
