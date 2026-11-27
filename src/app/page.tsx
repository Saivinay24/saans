import { connection } from "next/server";
import { Assistant } from "@/components/Assistant";

/** Rendered per request so Next can attach the CSP nonce from src/proxy.ts to its scripts. */
export default async function Home() {
  await connection();
  return (
    <main id="main" className="shell">
      <header className="masthead">
        <p className="brand" aria-label="Saans">saans</p>
        <h1>Plan your family&rsquo;s day around the smog.</h1>
        <p className="lede">
          Live air quality for your city, the cleanest hours for walks and errands, fixes for the air inside your home, and lower-emission swaps, each with its impact worked out.
        </p>
      </header>
      <Assistant />
      <footer className="footer">
        <p>
          Air data: Open-Meteo (Copernicus CAMS model). Index: CPCB National AQI, applied to hourly values as a guide. Plans are written by Gemini and every number is checked against the computed facts. Not medical advice.
        </p>
      </footer>
    </main>
  );
}
