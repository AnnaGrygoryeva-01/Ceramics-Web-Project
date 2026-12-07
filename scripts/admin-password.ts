// `npm run admin:password`: makes a new random admin password and prints it with
// the ADMIN_PASSWORD_HASH line to put in .env. Only the hash goes in .env; the
// password itself is shown once, here. Changing the hash logs out every session.
//
//   npm run admin:password                 a new random password
//   npm run admin:password -- "my words"   the hash of a password you choose
import { generatePassword, hashPassword } from "@/server/admin/credentials";

const chosen = process.argv[2];
if (chosen !== undefined && chosen.length < 12) {
  console.error("admin:password: please use at least 12 characters");
  process.exit(1);
}
const password = chosen ?? generatePassword();
if (!chosen) console.log(`New admin password: ${password}\n`);
console.log("Put this line in .env (replacing the old one), then deploy:\n");
console.log(`ADMIN_PASSWORD_HASH=${hashPassword(password)}`);
