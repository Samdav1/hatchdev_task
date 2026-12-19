"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AppLayout({ children }) {
  const [status, setStatus] = useState("checking");
  const router = useRouter();

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => {
        if (!active) return;
        if (res.ok) {
          setStatus("ok");
        } else {
          router.replace("/login");
        }
      })
      .catch(() => {
        if (active) router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (status !== "ok") {
    return <div className="card empty">Checking session…</div>;
  }

  return children;
}
