import "./globals.css";

export const metadata = {
  title: "Sentinel Teams Gateway — Dashboard",
  description: "Team operations console for the Sentinel Teams Gateway v2.0",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <span className="brand">Sentinel Teams</span>
          <a href="/">Overview</a>
          <a href="/orgs">Organizations</a>
          <a href="/stabilize">Stabilize</a>
          <a href="/telemetry">Telemetry</a>
          <a href="/health">Health</a>
        </nav>
        <main>{children}</main>
        <footer>Sentinel Teams Gateway v2.0 — team dashboard (BFF holds gateway secrets server-side)</footer>
      </body>
    </html>
  );
}
