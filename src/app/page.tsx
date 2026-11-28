import { connection } from "next/server";
import { Assistant } from "@/components/Assistant";

/** Rendered per request so Next can attach the CSP nonce from src/proxy.ts to its scripts. */
export default async function Home() {
  await connection();
  return (
    <main id="main" className="shell">
      <Assistant
        intro={
          <header className="masthead">
            <p className="brand" aria-label="Saans">
              saans
            </p>
            <h1>Plan your family&rsquo;s day around the smog.</h1>
          </header>
        }
        note={
          <footer className="note">
            <p>
              Air data from Open-Meteo (Copernicus CAMS). AQI on the CPCB National scale, applied to hourly values as a guide. Gemini writes the plan and every number is checked against the computed facts. Not medical advice.
            </p>
          </footer>
        }
      />
    </main>
  );
}
