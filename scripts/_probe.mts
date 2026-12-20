import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "../src/lib/chat/prompt";
process.loadEnvFile(".env.local");
const extra = process.argv[2] ?? "";
const system = SYSTEM_PROMPT.replace("- Answer in the language", extra + "\n- Answer in the language");
const cases = [
  ["Maintenance FAQ > My garbage disposal stopped working. What should I try first?\nTurn off the switch, then press the red reset button on the bottom of the unit and try again. Never put your hand into the disposal. If it still doesn't work, submit a routine request.", "My garbage disposal stopped working. What should I do?"],
  ["Tenant Handbook > 9. Balconies, Grills and Decorations\nCharcoal and gas grills are not allowed on balconies. Electric grills are allowed. Keep balconies free of storage; bikes and plants are fine.", "Can I have a grill on my balcony?"],
  ["Maintenance FAQ > What counts as an emergency?\n- Fire or smoke (call 911 first)\n- Gas smell: leave the apartment immediately, then call 911 and the gas company's emergency line from outside. Do not use light switches.\nFor any of these, call the 24/7 emergency line at (503) 555-0188.", "I smell gas"],
  ["Fees & Pricing > 4. Pet Fees\nPet | Pet deposit (refundable) | Monthly pet rent\nDog | $300 per dog | $35 per dog\nCat | $300 per cat | $35 per cat\nMaximum 2 pets per apartment. Dogs up to 50 lbs each.", "How much does a dog cost?"],
];
const client = new Anthropic();
for (const [doc, q] of cases) {
  const msg = await client.messages.create({
    model: "claude-haiku-5-5", max_tokens: 2048, output_config: { effort: "low" }, system,
    messages: [{ role: "user", content: [
      { type: "document", source: { type: "text", media_type: "text/plain", data: doc }, title: doc.split("\n")[0], citations: { enabled: true } },
      { type: "text", text: q }] }],
  } as any);
  console.log(`--- ${q}\n` + (msg.content as any[]).map((b) => b.citations ? `[${b.text}]` : b.text).join(""));
}
