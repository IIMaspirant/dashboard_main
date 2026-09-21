import mongoose from "mongoose";
import config from "./src/config/config.js";
import User from "./src/models/user.model.js";

const email = process.argv[2];

if (!email) {
  console.log("Usage: node make-admin.js <user-email>");
  process.exit(1);
}

async function promote() {
  await mongoose.connect(config.mongoURI);
  const user = await User.findOneAndUpdate(
    { email: email.trim().toLowerCase() },
    { role: "admin", isAdmin: true },
    { new: true }
  );

  if (!user) {
    console.error(`Error: User with email "${email}" not found in database.`);
  } else {
    console.log(`\n🎉 Success: ${user.username} (${user.email}) has been granted Administrator privileges!`);
  }
  await mongoose.connection.close();
}

promote().catch(err => {
  console.error("Failed to promote user:", err.message);
  process.exit(1);
});
