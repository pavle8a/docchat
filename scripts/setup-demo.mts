/**
 * Creates (or resets) the shared "Try the demo" account:
 * 1. a user that is already confirmed (no email link needed),
 * 2. with the PDFs from demo-docs/ uploaded and processed,
 * 3. then marked read-only (app_metadata.demo = true, see
 *    supabase/migrations/20261220000000_demo_account.sql).
 *
 * Usage: npm run setup-demo
 * Reads from .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
 * SUPABASE_SECRET_KEY, DEMO_EMAIL, DEMO_PASSWORD.
 * Safe to run again: it replaces the demo documents with fresh copies.
 */
import { readdir, readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { BUCKET, processDocument } from "../src/lib/documents/process";

process.loadEnvFile(".env.local");

const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
const email = requireEnv("DEMO_EMAIL").toLowerCase();
const password = requireEnv("DEMO_PASSWORD");
const options = { auth: { persistSession: false, autoRefreshToken: false } };

// The admin client (secret key) manages the account itself.
const admin = createClient(url, requireEnv("SUPABASE_SECRET_KEY"), options);

// 1. The account, unlocked (demo: false) while its documents change.
const userId = await createOrUnlockUser();
console.log(`Demo account: ${email}`);

// 2. Log in as the demo user: uploads and the embed function need a logged-in user.
const supabase = createClient(url, requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), options);
const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
if (loginError) throw new Error(`Logging in as the demo user failed: ${loginError.message}`);

// 3. Remove the old demo documents (their chunks are deleted with them).
const { data: old, error: oldError } = await supabase.from("documents").select("id, storage_path");
if (oldError) throw new Error(`Reading the old documents failed: ${oldError.message}`);
if (old.length > 0) {
  await supabase.storage.from(BUCKET).remove(old.map((d) => d.storage_path));
  await supabase.from("documents").delete().in("id", old.map((d) => d.id));
  console.log(`Removed ${old.length} old document(s).`);
}

// 4. Upload and process each PDF, the same way the Upload button does.
let allReady = true;
const files = (await readdir("demo-docs")).filter((f) => f.toLowerCase().endsWith(".pdf")).sort();
for (const fileName of files) {
  const bytes = new Uint8Array(await readFile(`demo-docs/${fileName}`));
  const id = crypto.randomUUID();
  const doc = { id, file_name: fileName, storage_path: `${userId}/${id}.pdf` };

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(doc.storage_path, bytes, { contentType: "application/pdf" });
  if (uploadError) throw new Error(`Uploading ${fileName} failed: ${uploadError.message}`);

  const { error: insertError } = await supabase.from("documents").insert({ ...doc, size_bytes: bytes.length });
  if (insertError) throw new Error(`Saving ${fileName} failed: ${insertError.message}`);

  await processDocument(supabase, doc, bytes);

  const { data: result } = await supabase
    .from("documents")
    .select("status, error, chunk_count")
    .eq("id", id)
    .single();
  if (result?.status === "ready") console.log(`Ready: ${fileName} (${result.chunk_count} sections)`);
  else {
    allReady = false;
    console.log(`FAILED: ${fileName}: ${result?.error ?? "unknown error"}`);
  }
}
await supabase.auth.signOut();

// 5. Lock the account: from now on the database refuses any change to its documents.
const { error: lockError } = await admin.auth.admin.updateUserById(userId, { app_metadata: { demo: true } });
if (lockError) throw new Error(`Marking the account as demo failed: ${lockError.message}`);

console.log(allReady ? "\nDone. The demo account is ready and read-only." : "\nSome documents failed. Run it again.");
if (!allReady) process.exitCode = 1;

/* ---------- helpers ---------- */

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. Add it to .env.local.`);
  return value;
}

/** Creates the confirmed demo user, or resets the password of the existing one. */
async function createOrUnlockUser() {
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // already confirmed: no email is sent
    app_metadata: { demo: false },
  });
  if (!created.error) return created.data.user.id;
  if (created.error.code !== "email_exists") throw new Error(`Creating the user failed: ${created.error.message}`);

  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(`Finding the user failed: ${error.message}`);
  const user = data.users.find((u) => u.email?.toLowerCase() === email);
  if (!user) throw new Error(`The user ${email} exists but could not be found.`);

  const updated = await admin.auth.admin.updateUserById(user.id, {
    password,
    email_confirm: true,
    app_metadata: { demo: false },
  });
  if (updated.error) throw new Error(`Updating the user failed: ${updated.error.message}`);
  return user.id;
}
