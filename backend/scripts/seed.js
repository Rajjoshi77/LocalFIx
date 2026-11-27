import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Category from "../models/Category.js";

const categories = [
  { name: "Electrician", description: "Electrical repairs, wiring, fans, switchboards and appliance fixes", icon: "zap" },
  { name: "Plumber", description: "Leakages, taps, pipes, water tanks and bathroom fittings", icon: "droplets" },
  { name: "AC Repair", description: "AC servicing, gas refill, installation and cooling issues", icon: "wind" },
  { name: "Home Cleaning", description: "Deep cleaning, bathroom, kitchen and sofa cleaning", icon: "sparkles" },
  { name: "Carpenter", description: "Furniture repair, door hinges, wardrobes and woodwork", icon: "hammer" },
  { name: "Painting", description: "Interior and exterior painting, putty, polish and texture work", icon: "paintbrush" },
];

const run = async () => {
  await connectDB();

  for (const c of categories) {
    const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const exists = await Category.findOne({ slug });
    if (exists) {
      console.log(`- ${c.name} already exists, skipping`);
    } else {
      await Category.create(c);
      console.log(`+ created category: ${c.name}`);
    }
  }

  console.log("Seeding complete.");
  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
