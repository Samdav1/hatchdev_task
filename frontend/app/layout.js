import "./globals.css";

export const metadata = {
  title: "Attendance Tracker",
  description: "Simple attendance tracking app",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <div className="container topbar-inner">
            <a href="/" className="brand">
              <span className="brand-mark">✓</span> Attendance
            </a>
            <nav className="nav">
              <a href="/">Daily</a>
              <a href="/employees">Employees</a>
            </nav>
          </div>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
