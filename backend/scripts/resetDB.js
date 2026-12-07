// Reset the database to a fresh state.
//
//   node scripts/resetDB.js           → wipe accounts + activity, KEEP categories
//   node scripts/resetDB.js --all     → wipe everything including categories
//
// Run it against whichever MONGO_URI is in .env (or pass one inline):
//   MONGO_URI="mongodb+srv://..." node scripts/resetDB.js
//
import "dotenv/config";
import mongoose from "mongoose";

const URI = process.env.MONGO_URI;
if (!URI) {
  console.error("❌ No MONGO_URI set — put it in backend/.env or pass it inline.");
  process.exit(1);
}
if (!URI.includes("mongodb+srv") && process.argv.includes("--prod-check")) {
  // sanity guard so nobody nukes localhost thinking it's prod
  console.error("⚠️  This does not look like an Atlas URI. Refusing (remove --prod-check to override).");
  process.exit(1);
}

const wipeAll = process.argv.includes("--all");

const USER_DATA = [
  "users",
  "providers",
  "bookings",
  "payments",
  "reviews",
  "notifications",
  "chats",
  "chatmessages",
  "wallettransactions",
];
const CATALOG = ["categories"];

const collections = wipeAll ? [...USER_DATA, ...CATALOG] : USER_DATA;

console.log(`\nConnecting to: ${URI.replace(/\/\/[^@]+@/, "//<credentials>@")}`);
await mongoose.connect(URI);
const conn = mongoose.connection;

console.log(`\n⚠️  Wiping ${collections.length} collections (${wipeAll ? "FULL reset" : "accounts + activity, categories kept"}):\n`);

let dropped = 0;
for (const name of collections) {
  const exists = await conn.db.listCollections({ name }).hasNext();
  if (exists) {
    await conn.db.dropCollection(name);
    console.log(`   🗑️  dropped: ${name}`);
    dropped++;
  } else {
    console.log(`   ⏭️  not found (skipped): ${name}`);
  }
}

// Users collection holds the indexes (unique email, referralCode) — recreated on next boot
console.log(`\n✅ Done — ${dropped} collections dropped. Database is ${wipeAll ? "completely" : "user-data"} fresh.`);
console.log("   Next: restart/redeploy the API, then register your first real account.\n");
await mongoose.disconnect();
process.exit(0);
