/** The single page. Server-rendered per request so the CSP nonce reaches Next's scripts. */
import { connection } from "next/server";
import { Assistant } from "@/components/Assistant";

/** Rendered per request so Next can attach the CSP nonce from src/proxy.ts to its scripts. */
export default async function Home() {
  await connection();
  return (
    <main id="main" className="shell">
      <Assistant />
    </main>
  );
}
