import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Provider from "../models/Provider.js";
import Category from "../models/Category.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";

const DEMO_PASSWORD = "password123";

// Demo providers across India — Ahmedabad home base + major metros
const metroProviders = [
  { name: "Vikram Malhotra", email: "vikram@demo.localfix", business: "Delhi Voltage Experts", cats: ["Electrician"], exp: 9, price: 299, area: "New Delhi", coords: [77.209, 28.6139], rating: 4.7, count: 31, desc: "MCB upgrades, inverter wiring and emergency electrical repairs across the capital." },
  { name: "Sana Qureshi", email: "sana@demo.localfix", business: "Mumbai AquaFix Plumbing", cats: ["Plumber"], exp: 7, price: 349, area: "Mumbai", coords: [72.8777, 19.076], rating: 4.8, count: 44, desc: "Leak detection, bathroom renovation plumbing and high-rise pipe repairs." },
  { name: "Arjun Reddy", email: "arjun@demo.localfix", business: "Hyderabad CoolZone AC", cats: ["AC Repair"], exp: 11, price: 499, area: "Hyderabad", coords: [78.4867, 17.385], rating: 4.9, count: 58, desc: "Split AC installation, gas top-up and annual maintenance for homes and offices." },
  { name: "Meera Nair", email: "meera@demo.localfix", business: "Bengaluru SparkleClean", cats: ["Home Cleaning"], exp: 5, price: 799, area: "Bengaluru", coords: [77.5946, 12.9716], rating: 4.9, count: 71, desc: "Deep cleaning, move-in/move-out cleaning and sofa shampooing with trained staff." },
  { name: "Tanmay Deshmukh", email: "tanmay@demo.localfix", business: "Pune Prime Carpentry", cats: ["Carpenter"], exp: 10, price: 399, area: "Pune", coords: [73.8567, 18.5204], rating: 4.6, count: 39, desc: "Modular kitchens, wardrobe fitting and furniture repair with premium finishes." },
  { name: "Kavita Sharma", email: "kavita@demo.localfix", business: "Jaipur Royal Painters", cats: ["Painting"], exp: 8, price: 999, area: "Jaipur", coords: [75.7873, 26.9124], rating: 4.7, count: 33, desc: "Royale play textures, exterior weather-coat and full-home repainting." },
  { name: "Suresh Iyer", email: "sureshiyer@demo.localfix", business: "Chennai CircuitCare", cats: ["Electrician"], exp: 6, price: 279, area: "Chennai", coords: [80.2707, 13.0827], rating: 4.5, count: 26, desc: "Wiring checks, stabilizer setup and monsoon-safe electrical inspections." },
  { name: "Rohan Das", email: "rohan@demo.localfix", business: "Kolkata PipeWorks", cats: ["Plumber"], exp: 4, price: 249, area: "Kolkata", coords: [88.3639, 22.5726], rating: 4.4, count: 18, desc: "Old-building pipe replacement, tank cleaning and 24/7 emergency plumbing." },
];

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
  ...metroProviders,
];

const CUSTOMER_POOL = [
  "customer@demo.localfix",
  "cust2@demo.localfix",
  "priya@demo.localfix",
];

// 3 real reviews per provider (varied ratings + comments)
const REVIEW_SEEDS = Object.fromEntries(
  [
    ["ramesh@demo.localfix", [
      [5, "Fixed the short circuit within an hour. Very professional and fairly priced."],
      [5, "Installed all fans and lights neatly. Highly recommended."],
      [4, "Good work overall, came slightly late but finished the job well."],
    ]],
    ["kiran@demo.localfix", [
      [5, "Solved our inverter issue quickly. Explained everything clearly."],
      [4, "Prompt service for emergency call-out at night."],
      [4, "Fair pricing and tidy work."],
    ]],
    ["deep@demo.localfix", [
      [4, "Good plumbing work, arrived on time."],
      [5, "Fixed a stubborn leakage that two others had missed."],
      [4, "Professional and polite, cleaned up after the job."],
    ]],
    ["alpesh@demo.localfix", [
      [4, "Affordable and honest. Installed new taps neatly."],
      [3, "Job done but had to reschedule once."],
      [4, "Decent work for the price."],
    ]],
    ["jayesh@demo.localfix", [
      [5, "AC cooling issue solved on first visit. Excellent work."],
      [5, "Very thorough gas refill and servicing. AC feels new."],
      [4, "Reliable technician, fair price for AC install."],
    ]],
    ["nikhil@demo.localfix", [
      [4, "Did a proper annual maintenance check. Will book again."],
    ]],
    ["suresh@demo.localfix", [
      [5, "Beautiful modular wardrobe repair. True craftsman."],
      [4, "Fixed door hinges and realigned the cabinet perfectly."],
      [5, "Fair price, quality woodwork, on time."],
    ]],
    ["mahesh@demo.localfix", [
      [4, "Deep cleaning team was professional and on time."],
      [5, "Kitchen and bathroom look brand new!"],
      [4, "Good service, booked again for next month."],
    ]],
    ["vinod@demo.localfix", [
      [5, "Flawless interior painting, zero mess afterwards."],
      [4, "Nice finish on the exterior walls."],
      [4, "Suggested great color combinations. Very happy."],
    ]],
  ]
);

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
      });
      console.log(`+ provider: ${d.business}`);
    }
  }

    // Extra demo customers so reviews come from different people
  const extraCustomers = [];
  for (const email of CUSTOMER_POOL.slice(1)) {
    let c = await User.findOne({ email });
    if (!c) {
      c = await User.create({
        name: email.split("@")[0].replace(/^./, (m) => m.toUpperCase()) + " (Demo)",
        email,
        password: DEMO_PASSWORD,
        role: "customer",
        address: { area: "Satellite" },
      });
      console.log(`+ created demo customer: ${email}`);
    }
    extraCustomers.push(c);
  }
  const allCustomers = [demoCustomer, ...extraCustomers];

  // Real review documents (with completed bookings) so pages have genuine feedback
  for (const [providerEmail, reviews] of Object.entries(REVIEW_SEEDS)) {
    const providerUser = await User.findOne({ email: providerEmail });
    if (!providerUser) continue;
    const provider = await Provider.findOne({ userId: providerUser._id });
    if (!provider) continue;

    for (let i = 0; i < reviews.length; i++) {
      const [rating, comment] = reviews[i];
      const existing = await Review.findOne({ providerId: provider._id, comment });
      if (existing) continue;

      const booking = await Booking.create({
        customerId: allCustomers[i % allCustomers.length]._id,
        providerId: provider._id,
        categoryId: provider.categories[0],
        serviceDate: new Date(Date.now() - (i + 2) * 7 * 24 * 3600 * 1000),
        timeSlot: "10:00-11:00",
        address: provider.serviceArea,
        problemDescription: "Demo service booking",
        estimatedPrice: provider.startingPrice,
        status: "completed",
      });

      await Review.create({
        customerId: allCustomers[i % allCustomers.length]._id,
        providerId: provider._id,
        bookingId: booking._id,
        rating,
        comment,
      });
      console.log(`+ review for ${provider.businessName}`);
    }
  }

  console.log("Demo seeding complete.");
  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
