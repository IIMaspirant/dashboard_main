import mongoose from "mongoose";
import config from "./src/config/config.js";
import User from "./src/models/user.model.js";

const targetArg = process.argv[2];

async function run() {
  await mongoose.connect(config.mongoURI);

  if (!targetArg) {
    const pending = await User.find({ verified: false }, "-password").sort({ createdAt: -1 });
    if (pending.length === 0) {
      console.log("\n✅ All registered aspirants are verified. No pending login approvals found in database.");
    } else {
      console.log(`\n📋 Pending Aspirant Login Approvals (${pending.length} awaiting review):`);
      console.log("─".repeat(70));
      pending.forEach((u, i) => {
        console.log(`  [${i + 1}] ${u.username.padEnd(20)} | ${u.email.padEnd(28)} | ${u.targetExam || 'CAT 2026'}`);
      });
      console.log("─".repeat(70));
      console.log("\nCommands:");
      console.log("  node approve-user.js <user-email>    # Approve a specific student");
      console.log("  node approve-user.js --all           # Approve all pending students at once\n");
    }
    await mongoose.connection.close();
    process.exit(0);
  }

  if (targetArg === "--all") {
    const result = await User.updateMany(
      { verified: false },
      { verified: true }
    );
    console.log(`\n🎉 Success: Approved ${result.modifiedCount} pending aspirant(s) for login! (verified: true)`);
    await mongoose.connection.close();
    process.exit(0);
  }

  const email = targetArg.trim().toLowerCase();
  const user = await User.findOneAndUpdate(
    { email },
    { verified: true },
    { new: true }
  );

  if (!user) {
    console.error(`\n❌ Error: Aspirant with email "${email}" not found in database.`);
  } else {
    console.log(`\n🎉 Success: Login approved for ${user.username} (${user.email})!`);
    console.log(`   Database Status: verified = true`);
    console.log(`   The student can now sign in using their credentials.\n`);
  }

  await mongoose.connection.close();
  process.exit(0);
}

run().catch(err => {
  console.error("Failed to process approval:", err.message);
  process.exit(1);
});
