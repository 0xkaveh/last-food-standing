"use client";

import Link from "next/link";
import { useState } from "react";

export function Kitchen() {
  const [secret, setSecret] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function reveal() {
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/reveal", {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}` },
      });
      const data = await response.json();
      setMessage(JSON.stringify(data, null, 2));
    } catch {
      setMessage("The kitchen didn't answer.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="page">
      <p className="kicker">Kitchen</p>
      <h1 className="brand">
        REVEAL
        <br />
        <span>TONIGHT</span>
      </h1>
      <p className="lede">This page is unlisted. The reveal only runs when the server&apos;s admin secret matches. Nothing here is a public skip button.</p>
      <label htmlFor="admin-secret">Admin secret</label>
      <input id="admin-secret" className="search" type="password" value={secret} onChange={(event) => setSecret(event.target.value)} autoComplete="off" />
      <div className="row-actions">
        <button className="btn kick" type="button" disabled={pending || secret.length < 8} onClick={reveal} data-testid="admin-reveal">
          {pending ? "Revealing…" : "Reveal tonight now"}
        </button>
        <Link className="btn follow" href="/">
          Back to the menu
        </Link>
      </div>
      {message && (
        <pre className="panel" style={{ padding: "0.8rem", overflow: "auto", whiteSpace: "pre-wrap" }} data-testid="admin-result">
          {message}
        </pre>
      )}
    </main>
  );
}
