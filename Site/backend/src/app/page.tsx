export default function Home() {
  return (
    <main
      style={{
        fontFamily: "system-ui, -apple-system, sans-serif",
        maxWidth: "640px",
        margin: "4rem auto",
        padding: "0 1.5rem",
        color: "#18221e",
        lineHeight: 1.6,
      }}
    >
      <h1 style={{ color: "#124837", marginBottom: "0.5rem" }}>
        JoYu Science — API Backend
      </h1>
      <p style={{ color: "#52605b", marginTop: 0 }}>
        Service API hébergé sur Render.com pour les paiements Stripe, l’envoi
        d’e-mails transactionnels (Resend) et les rappels automatiques.
      </p>
      <ul style={{ paddingLeft: "1.25rem", marginTop: "1.5rem" }}>
        <li>
          <code>GET /api/health</code> — État du service
        </li>
        <li>
          <code>POST /api/create-payment-intent</code> — Initialisation paiement
          Stripe intégré
        </li>
        <li>
          <code>POST /api/send-email</code> — Envoi d’e-mails via Resend
        </li>
        <li>
          <code>GET /api/cron/reminders</code> — Rappels automatiques (protégé
          par <code>CRON_SECRET</code>)
        </li>
      </ul>
    </main>
  );
}
