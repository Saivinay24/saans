/** Two facts as the rules engine produces them: today's advisory and a ventilation time, with their numbers. */
import type { Fact } from "@/lib/domain/recommendations";

/** The advisory carries today's AQI and PM2.5; the ventilation fact its own hour and reading. */
export const facts: Fact[] = [
  {
    id: "health-advisory",
    category: "health",
    title: "Air is Very Poor (AQI 351)",
    detail: "PM2.5 is 186 µg/m³.",
    numbers: [351, 186],
  },
  {
    id: "ventilate",
    category: "indoor",
    title: "Air out at 3 PM",
    detail: "Open windows at 3 PM (94 µg/m³).",
    numbers: [94, 15, 3],
  },
];
