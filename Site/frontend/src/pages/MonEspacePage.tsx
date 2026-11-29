import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import {
  Calendar,
  BookOpen,
  Building2,
  Users,
  FileText,
  Mail,
  LogOut,
  User,
} from "lucide-react";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";

export function MonEspacePage() {
  const { user, profile, loading, logout } = useAuth();
  const [bookings, setBookings] = useState<Array<Record<string, any>>>([]);
  const [purchases, setPurchases] = useState<Array<Record<string, any>>>([]);
  const [quotes, setQuotes] = useState<Array<Record<string, any>>>([]);

  const isEntreprise = profile?.role === "entreprise" || profile?.role === "admin";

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
    return <div className="py-20 text-center text-sm text-[#52605b]">Chargement de votre espace...</div>;
  }

  if (!user) {
    return <Navigate to="/connexion?redirect=/mon-espace" replace />;
  }

  return (
    <div>
      <section
        className={`py-14 border-b border-[#dfd9ca] ${
          isEntreprise
            ? "bg-gradient-to-br from-[#fbf9fc] via-[#f3edf7] to-white"
            : "bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white"
        }`}
      >
        <div className="max-w-[1100px] mx-auto px-5 md:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.18em] uppercase mb-2 ${
                isEntreprise ? "text-[#452e57]" : "text-[#9e7d43]"
              }`}
            >
              {isEntreprise ? (
                <>
                  <Building2 className="w-4 h-4" />
                  Espace Entreprise (B2B)
                </>
              ) : (
                <>
                  <User className="w-4 h-4" />
                  Espace Particulier
                </>
              )}
            </span>
            <h1
              className={`font-heading text-2xl sm:text-4xl font-semibold ${
                isEntreprise ? "text-[#452e57]" : "text-[#0f4a38]"
              }`}
            >
              {isEntreprise && profile?.companyName
                ? profile.companyName
                : profile?.fullName || "Mon espace"}
            </h1>
            <p className="text-xs sm:text-sm text-[#52605b] mt-1">
              Commanditaire / Contact : <strong>{profile?.fullName}</strong> • {profile?.email}
              {isEntreprise && profile?.siret ? ` • SIRET : ${profile.siret}` : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#dfd9ca] bg-white hover:bg-[#fbf9f4] text-xs font-bold text-[#141f1b] self-start sm:self-center cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Se déconnecter
          </button>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-5 md:px-8 py-12 pb-24 space-y-10">
        {isEntreprise ? (
          /* VUE ENTREPRISE : DEVIS, PARTICIPANTS & RÉCEPTIONS E-MAIL COMMANDITAIRE */
          <>
            <div className="bg-[#fbf9fc] border border-[#452e57]/25 rounded-2xl p-5 flex items-start gap-3.5 text-xs sm:text-sm">
              <Mail className="w-5 h-5 text-[#452e57] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#452e57]">Destinataire des devis &amp; confirmations :</strong>{" "}
                Tous les devis et e-mails de suivi sont envoyés exclusivement à{" "}
                <strong>{profile?.email}</strong>.
              </div>
            </div>

            <div>
              <h2 className="font-heading text-xl font-bold text-[#452e57] mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Devis &amp; Formations avec participants ({quotes.length})
              </h2>

              {quotes.length === 0 ? (
                <div className="bg-white border border-[#dfd9ca] rounded-2xl p-6 text-sm text-[#52605b]">
                  Aucun devis enregistré pour le moment.{" "}
                  <Link to="/reservation" className="text-[#452e57] font-bold underline">
                    Inscrire des participants &rarr;
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {quotes.map((q) => (
                    <div
                      key={q.id}
                      className="bg-white border border-[#dfd9ca] rounded-2xl p-5 sm:p-6 space-y-3 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd9ca] pb-3">
                        <div>
                          <span className="text-xs font-bold uppercase text-[#452e57]">
                            Devis {q.quoteNumber} • {q.slotLabel}
                          </span>
                          <h3 className="font-heading text-lg font-bold text-[#141f1b]">
                            {q.items?.[0]?.title || "Formation Entreprise"}
                          </h3>
                        </div>
                        <span className="font-heading text-xl font-bold text-[#452e57]">
                          {q.estimatedTotalHT > 0 ? `${q.estimatedTotalHT} € HT` : "Sur devis"}
                        </span>
                      </div>

                      <div className="text-xs text-[#52605b]">
                        Commanditaire : <strong>{q.orderer?.firstName} {q.orderer?.lastName}</strong> ({q.orderer?.email})
                      </div>

                      <div className="bg-[#fbf9f4] rounded-xl p-3.5">
                        <span className="text-xs font-bold text-[#452e57] inline-flex items-center gap-1.5 mb-2">
                          <Users className="w-3.5 h-3.5" />
                          Participants inscrits ({(q.participants || []).length})
                        </span>
                        <ul className="space-y-1 text-xs text-[#141f1b]">
                          {(q.participants || []).map((p: any, idx: number) => (
                            <li key={idx}>
                              • <strong>{p.firstName} {p.lastName}</strong> — {p.email} • {p.phone}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* VUE PARTICULIER : RENDEZ-VOUS & GUIDES NUMÉRIQUES */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#dfd9ca] rounded-2xl p-6 shadow-xs space-y-4">
              <h2 className="font-heading text-lg font-bold text-[#0f4a38] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#9e7d43]" />
                Mes rendez-vous &amp; séances ({bookings.length})
              </h2>
              {bookings.length === 0 ? (
                <p className="text-xs text-[#52605b]">
                  Aucune séance réservée.{" "}
                  <Link to="/reservation" className="text-[#0f4a38] font-bold underline">
                    Réserver une séance &rarr;
                  </Link>
                </p>
              ) : (
                <ul className="divide-y divide-[#dfd9ca] text-sm">
                  {bookings.map((b) => (
                    <li key={b.id} className="py-3">
                      <strong className="block text-[#141f1b]">{b.offerTitle}</strong>
                      <span className="text-xs text-[#52605b]">{b.slotLabel} — {b.amount} €</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-[#dfd9ca] rounded-2xl p-6 shadow-xs space-y-4">
              <h2 className="font-heading text-lg font-bold text-[#0f4a38] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#9e7d43]" />
                Mes iBooks &amp; guides numériques ({purchases.length})
              </h2>
              {purchases.length === 0 ? (
                <p className="text-xs text-[#52605b]">
                  Aucun guide acheté.{" "}
                  <Link to="/boutique" className="text-[#0f4a38] font-bold underline">
                    Découvrir la boutique &rarr;
                  </Link>
                </p>
              ) : (
                <ul className="divide-y divide-[#dfd9ca] text-sm">
                  {purchases.map((p) => (
                    <li key={p.id} className="py-3 flex items-center justify-between">
                      <span className="font-bold">{p.productTitle}</span>
                      <span className="text-xs font-semibold text-[#0f4a38]">{p.amount} €</span>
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