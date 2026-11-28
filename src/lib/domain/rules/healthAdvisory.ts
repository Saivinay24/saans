/** Today's band, the CPCB health statement, and who at home is most at risk. */
import { type Rule } from "./types";

/** Always first: today's AQI band, PM2.5, the CPCB health statement and who at home is most at risk. */
export const healthAdvisory: Rule = ({ aqi, pm25, risk, sensitive }) => {
  const who = sensitive.length > 0 ? ` Most at risk at home: ${sensitive.join(", ")}.` : "";
  return [
    {
      id: "health-advisory",
      category: "health",
      title: `Air is ${aqi.category.label} (AQI ${aqi.value})`,
      detail: `PM2.5 is ${Math.round(pm25)} µg/m³. CPCB guidance: ${aqi.category.healthImpact} Household risk today: ${risk}.${who}`,
      numbers: [aqi.value, Math.round(pm25)],
    },
  ];
};
