import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

const DEMO_USERS = [
  { name: "Admin User", email: "admin@nearme.co.za", password: "admin123", role: "ADMIN" as const },
  { name: "Sipho Dlamini", email: "provider@nearme.co.za", password: "provider123", role: "PROVIDER" as const },
  { name: "Amahle Khumalo", email: "customer@nearme.co.za", password: "customer123", role: "CUSTOMER" as const },
];

async function seedDemoUsers() {
  console.log("Seeding demo users…");

  for (const demo of DEMO_USERS) {
    const [existing] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, demo.email));

    if (existing) {
      const passwordHash = await bcrypt.hash(demo.password, 12);
      await db
        .update(usersTable)
        .set({ passwordHash, role: demo.role, name: demo.name, isVerified: true })
        .where(eq(usersTable.email, demo.email));
      console.log(`  Updated: ${demo.email} (${demo.role})`);
    } else {
      const passwordHash = await bcrypt.hash(demo.password, 12);
      await db.insert(usersTable).values({
        name: demo.name,
        email: demo.email,
        passwordHash,
        role: demo.role,
        isVerified: true,
      });
      console.log(`  Created: ${demo.email} (${demo.role})`);
    }
  }

  console.log("Done.");
  process.exit(0);
}

seedDemoUsers().catch(err => {
  console.error(err);
  process.exit(1);
});
