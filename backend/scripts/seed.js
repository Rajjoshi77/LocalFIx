import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Category from "../models/Category.js";
import User from "../models/User.js";

const categories = [
  { name: "Electrician", description: "Electrical repairs, wiring, fans, switchboards and appliance fixes", icon: "zap", image: "/images/categories/electrician.jpg" },
  { name: "Plumber", description: "Leakages, taps, pipes, water tanks and bathroom fittings", icon: "droplets", image: "/images/categories/plumber.jpg" },
  { name: "AC Repair", description: "AC servicing, gas refill, installation and cooling issues", icon: "wind", image: "/images/categories/ac-repair.jpg" },
  { name: "Home Cleaning", description: "Deep cleaning, bathroom, kitchen and sofa cleaning", icon: "sparkles", image: "/images/categories/home-cleaning.jpg" },
  { name: "Carpenter", description: "Furniture repair, door hinges, wardrobes and woodwork", icon: "hammer", image: "/images/categories/carpenter.jpg" },
  { name: "Painting", description: "Interior and exterior painting, putty, polish and texture work", icon: "paintbrush", image: "/images/categories/painting.jpg" },
];

const run = async () => {
  await connectDB();

  for (const c of categories) {
    const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const exists = await Category.findOne({ slug });
    if (exists) {
      // keep description/icon fresh and ensure the category image is set
      await Category.updateOne(
        { _id: exists._id },
        { $set: { description: c.description, icon: c.icon, image: c.image } }
      );
      console.log(`~ updated category: ${c.name}`);
    } else {
      await Category.create(c);
      console.log(`+ created category: ${c.name}`);
    }
  }

  // Admin account
  const adminEmail = "admin@localfix.com";
  const adminExists = await User.findOne({ email: adminEmail });
  if (adminExists) {
    console.log("- admin already exists, skipping");
  } else {
    await User.create({
      name: "GlobalFix Admin",
      email: adminEmail,
      password: "admin12345",
      role: "admin",
    });
    console.log("+ created admin: admin@localfix.com / admin12345");
  }

  console.log("Seeding complete.");
  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
