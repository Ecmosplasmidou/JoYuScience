import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "JoYu Science — API Backend",
  description: "API Stripe, Mailing Resend et Rappels JoYu Science",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
