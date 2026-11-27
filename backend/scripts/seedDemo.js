import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Provider from "../models/Provider.js";
import Category from "../models/Category.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";

const DEMO_PASSWORD = "password123";

// [lng, lat] coordinates around Ahmedabad
const demoProviders = [
  { name: "Ramesh Patel", email: "ramesh@demo.localfix", business: "Ramesh Electrical Services", cats: ["Electrician"], exp: 8, price: 249, area: "Navrangpura", coords: [72.559, 23.0362], rating: 4.8, count: 42, desc: "Wiring, fans, switchboards and appliance repairs with 1-year service warranty." },
  { name: "Kiran Solanki", email: "kiran@demo.localfix", business: "Kiran Electric Works", cats: ["Electrician"], exp: 5, price: 199, area: "Satellite", coords: [72.5099, 23.0276], rating: 4.5, count: 27, desc: "Quick electrical fixes, inverter installation and emergency call-outs." },
  { name: "Deep Bhatt", email: "deep@demo.localfix", business: "Deep Plumbing Solutions", cats: ["Plumber"], exp: 6, price: 199, area: "Maninagar", coords: [72.6027, 23.0017], rating: 4.7, count: 35, desc: "Leakage repair, tap and pipe fitting, tank cleaning and bathroom plumbing." },
  { name: "Alpesh Mistry", email: "alpesh@demo.localfix", business: "Alpesh Plumbing Service", cats: ["Plumber"], exp: 3, price: 249, area: "Bopal", coords: [72.465, 23.0297], rating: 4.2, count: 14, desc: "Affordable plumbing repairs and new fittings for homes and offices." },
  { name: "Jayesh Chauhan", email: "jayesh@demo.localfix", business: "Cool Care AC Services", cats: ["AC Repair"], exp: 10, price: 449, area: "Vastrapur", coords: [72.5331, 23.0365], rating: 4.9, count: 61, desc: "AC servicing, gas refill, installation and cooling troubleshooting for all brands." },
  { name: "Nikhil Shah", email: "nikhil@demo.localfix", business: "Shah AC & Refrigeration", cats: ["AC Repair"], exp: 4, price: 399, area: "CG Road", coords: [72.5639, 23.0339], rating: 4.4, count: 22, desc: "Split and window AC service, repair and annual maintenance contracts.", unavailable: true },
  { name: "Suresh Vaghela", email: "suresh@demo.localfix", business: "Suresh Woodwork & Furniture", cats: ["Carpenter"], exp: 12, price: 299, area: "Paldi", coords: [72.5776, 23.0204], rating: 4.6, count: 38, desc: "Custom furniture, wardrobe repair, door hinges and modular woodwork." },
  { name: "Mahesh Prajapati", email: "mahesh@demo.localfix", business: "Sparkle Home Cleaning", cats: ["Home Cleaning"], exp: 2, price: 499, area: "Thaltej", coords: [72.5093, 23.0453], rating: 4.3, count: 19, desc: "Deep home cleaning, bathroom, kitchen and sofa cleaning with professional team." },
  { name: "Vinod Rabari", email: "vinod@demo.localfix", business: "Vinod Painting Studio", cats: ["Painting"], exp: 7, price: 899, area: "Navrangpura", coords: [72.559, 23.0362], rating: 4.5, count: 25, desc: "Interior and exterior painting, putty, polish and texture finishes." },
];

const REVIEW_SEEDS = [
  { providerEmail: "ramesh@demo.localfix", rating: 5, comment: "Fixed the short circuit within an hour. Very professional and fairly priced." },
  { providerEmail: "ramesh@demo.localfix", rating: 5, comment: "Installed all fans and lights neatly. Highly recommended." },
  { providerEmail: "jayesh@demo.localfix", rating: 5, comment: "AC cooling issue solved on first visit. Excellent work." },
  { providerEmail: "deep@demo.localfix", rating: 4, comment: "Good plumbing work, arrived on time." },
];

const run = async () => {
  await connectDB();

  // Demo customer for bookings/reviews
  let demoCustomer = await User.findOne({ email: "customer@demo.localfix" });
  if (!demoCustomer) {
    demoCustomer = await User.create({
      name: "Demo Customer",
      email: "customer@demo.localfix",
      password: DEMO_PASSWORD,
      role: "customer",
      address: { area: "Navrangpura" },
    });
    console.log("+ created demo customer");
  }

  for (const d of demoProviders) {
    let user = await User.findOne({ email: d.email });
    if (!user) {
      user = await User.create({
        name: d.name,
        email: d.email,
        password: DEMO_PASSWORD,
        role: "provider",
        address: { area: d.area },
      });
      console.log(`+ user: ${d.name}`);
    }

    let provider = await Provider.findOne({ userId: user._id });
    const categoryIds = [];
    for (const catName of d.cats) {
      const cat = await Category.findOne({
        slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      });
      if (cat) categoryIds.push(cat._id);
    }
    if (!provider) {
      provider = await Provider.create({
        userId: user._id,
        businessName: d.business,
        description: d.desc,
        experience: d.exp,
        startingPrice: d.price,
        categories: categoryIds,
        serviceArea: d.area,
        location: { type: "Point", coordinates: d.coords },
        availability: {
          days: [1, 2, 3, 4, 5, 6],
          startTime: "09:00",
          endTime: "18:00",
          isAvailable: !d.unavailable,
        },
        isVerified: true,
        verificationStatus: "approved",
        averageRating: d.rating,
        reviewCount: d.count,
      });
      console.log(`+ provider: ${d.business}`);
    }
  }

  // Real review documents (with completed bookings) so detail pages have feedback
  for (const r of REVIEW_SEEDS) {
    const providerUser = await User.findOne({ email: r.providerEmail });
    if (!providerUser) continue;
    const provider = await Provider.findOne({ userId: providerUser._id });
    if (!provider) continue;

    const existing = await Review.findOne({
      providerId: provider._id,
      comment: r.comment,
    });
    if (existing) continue;

    const booking = await Booking.create({
      customerId: demoCustomer._id,
      providerId: provider._id,
      categoryId: provider.categories[0],
      serviceDate: new Date(Date.now() - 7 * 24 * 3600 * 1000),
      timeSlot: "10:00 AM - 11:00 AM",
      address: "Navrangpura, Ahmedabad",
      problemDescription: "Demo booking",
      estimatedPrice: provider.startingPrice,
      status: "completed",
    });

    await Review.create({
      customerId: demoCustomer._id,
      providerId: provider._id,
      bookingId: booking._id,
      rating: r.rating,
      comment: r.comment,
    });
    console.log(`+ review for ${provider.businessName}`);
  }

  console.log("Demo seeding complete.");
  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
