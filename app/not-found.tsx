import { SITE_NAME } from "@/lib/public";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <p className="kicker">{SITE_NAME}</p>
      <h1 className="brand">
        OFF
        <br />
        <span>THE</span>
        <br />
        MENU
      </h1>
      <p className="lede">That plate is gone, or it was never served.</p>
      <Link className="btn follow" href="/">
        Back to the menu
      </Link>
    </main>
  );
}
