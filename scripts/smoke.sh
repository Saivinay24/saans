#!/usr/bin/env bash
# Live smoke: CSP header, 16 plans (4 cities x 4 languages) with latency, AQI and AI-verified line counts, then cached repeats.
# Run: bash scripts/smoke.sh > evidence/live-smoke-$(date +%F).txt
U=${1:-https://saans-smog.vercel.app}
echo "# Live smoke $(date '+%F %H:%M %Z') against $U"
curl -sI "$U" | grep -iE "^HTTP|content-security-policy"
body() { printf '{"location":{"city":"%s"},"language":"%s","household":{"children":true,"elderly":true,"respiratoryCondition":false,"heartCondition":false,"pregnancy":false},"lifestyle":{"activities":["morningWalk","schoolRun"],"commuteMode":"car","commuteKmPerDay":18,"commuteDaysPerWeek":5},"home":{"hasPurifier":false,"cookingFuel":"lpg","usesCoilsOrIncense":true,"indoorSmoking":false}}' "$1" "$2"; }
for c in Delhi Kolkata Chennai Lucknow; do for l in en hi bn ta; do
  out=$(curl -s -o /tmp/saans-smoke.json -w "%{http_code} %{time_total}" -X POST "$U/api/plan" -H 'content-type: application/json' -d "$(body $c $l)")
  echo "$c $l $out $(python3 -c "import json;d=json.load(open('/tmp/saans-smoke.json'));print('AQI',d['aqi']['value'],d['aqi']['category']['label'],'risk',d['risk'],'ai',sum(f['source']=='ai' for f in d['facts']),'/',len(d['facts']),'|',d['headline'])")"
  sleep 4
done; done
echo "# cached repeats (Delhi en)"
for i in 1 2 3 4 5; do curl -s -o /dev/null -w "%{time_total}\n" -X POST "$U/api/plan" -H 'content-type: application/json' -d "$(body Delhi en)"; done
