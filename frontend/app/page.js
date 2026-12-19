import Link from "next/link";

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <span className="hero-badge">Simple team attendance</span>
        <h1>Know who&apos;s in, in seconds.</h1>
        <p>
          Mark daily attendance for your team, browse past days, and manage your
          roster — all from one clean dashboard.
        </p>
        <div className="hero-actions">
          <Link className="btn btn-primary" href="/register">
            Create free account
          </Link>
          <Link className="btn btn-ghost" href="/login">
            Sign in
          </Link>
        </div>
      </section>

      <section className="feature-grid">
        <div className="feature">
          <div className="feature-icon">✓</div>
          <h3>Daily roster</h3>
          <p>Mark each person present, late, or absent with one click.</p>
        </div>
        <div className="feature">
          <div className="feature-icon">▦</div>
          <h3>Date history</h3>
          <p>Pick any date to see or update what was recorded that day.</p>
        </div>
        <div className="feature">
          <div className="feature-icon">☺</div>
          <h3>Team management</h3>
          <p>Add or remove employees whenever your team changes.</p>
        </div>
      </section>

      <section className="cta-banner">
        <div>
          <h2>Ready to mark today&apos;s attendance?</h2>
          <p>Create an account or sign in to open the dashboard.</p>
        </div>
        <Link className="btn btn-primary" href="/register">
          Get started
        </Link>
      </section>
    </>
  );
}
