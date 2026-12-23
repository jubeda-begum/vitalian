// Run from the backend folder:  node test-gemini.mjs
// Checks your Gemini setup and prints which models your key can use.
import "dotenv/config";
import fs from "node:fs";

const key = process.env.GEMINI_API_KEY;
const wanted = process.env.GEMINI_MODEL || "gemini-2.5-flash";

console.log("1) GEMINI_API_KEY found in .env:", Boolean(key), key ? `(length ${key.length}, starts with ${key.slice(0, 4)})` : "");
if (key && /["'\s]/.test(key)) console.log("   WARNING: the key contains quotes or spaces. Remove them in .env");

const svc = fs.existsSync("services/aiService.js") ? fs.readFileSync("services/aiService.js", "utf8") : "";
console.log("2) services/aiService.js knows about Gemini:", svc.includes("GEMINI_API_KEY"));
if (!svc.includes("GEMINI_API_KEY")) console.log("   -> You have the OLD file. Replace the services folder with the one from the new zip.");

console.log("3) Model that will be used:", wanted);
if (!key) process.exit(1);

const base = "https://generativelanguage.googleapis.com/v1beta";
const short = (t) => String(t).replace(/\s+/g, " ").slice(0, 300);

try {
  const list = await fetch(`${base}/models?pageSize=100`, { headers: { "x-goog-api-key": key } });
  console.log("4) Asking Google which models your key can use... status", list.status);
  const body = await list.json().catch(() => ({}));
  if (!list.ok) {
    console.log("   Google says:", short(body.error?.message || JSON.stringify(body)));
    console.log("   -> The key is probably wrong or disabled. Make a new one at aistudio.google.com/apikey");
    process.exit(1);
  }
  const names = (body.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map((m) => m.name.replace("models/", ""));
  console.log("   Models you can use:\n    " + names.filter((n) => n.startsWith("gemini")).join("\n    "));
  if (!names.includes(wanted)) {
    console.log(`   -> "${wanted}" is NOT in that list. Add a line like GEMINI_MODEL=<one of the names above> to .env`);
  }
} catch (e) {
  console.log("   Could not reach Google:", e.message, "\n   -> Check your internet, VPN or firewall.");
  process.exit(1);
}

try {
  const res = await fetch(`${base}/models/${encodeURIComponent(wanted)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Say hello in five words." }] }] }),
  });
  const data = await res.json().catch(() => ({}));
  console.log("5) Test question to", wanted, "... status", res.status);
  if (res.ok) {
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "(empty reply)";
    console.log("   Reply:", short(text));
    console.log("\nALL GOOD. Restart your backend (Ctrl+C, then npm run dev) and try the AI features.");
  } else {
    console.log("   Google says:", short(data.error?.message || JSON.stringify(data)));
  }
} catch (e) {
  console.log("   Request failed:", e.message);
}