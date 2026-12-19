import "./globals.css";
import Nav from "../components/nav";

export const metadata = {
  title: "Attendance Tracker",
  description: "Simple attendance tracking app",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
