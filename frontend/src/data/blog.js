/* Blog content — real, useful guides that support the service landing pages.
   Each article links internally to SEO pages (electrician-in-mumbai etc.)
   to build topical authority. Rendered by pages/BlogPost.jsx and prerendered
   at build time by scripts/gen-seo.mjs. */

export const BLOG_POSTS = [
  {
    slug: "ac-service-cost-india",
    title: "How Much Does AC Servicing Cost in India? A 2026 Price Guide",
    description:
      "Honest AC service prices across India: what ₹349 gets you, what deep cleaning should cost, when gas refill is worth it, and how to avoid overcharging.",
    date: "2026-12-10",
    readTime: 6,
    tag: "AC Repair",
    related: ["ac-repair-in-mumbai", "ac-repair-in-delhi", "ac-repair-in-bengaluru"],
    sections: [
      {
        h2: "The three types of AC service (and what each should cost)",
        paras: [
          "Most confusion around AC pricing comes from mixing up three very different jobs. A basic servicing — filter cleaning, coil wash, drain flush and a general check — should cost ₹349 to ₹499 for a split AC anywhere in India. A deep cleaning, where the technician dismantles the indoor unit and power-washes the blower and coils with a chemical solution, runs ₹599 to ₹899. And a gas top-up or refill is priced separately by refrigerant type: R32 typically ₹1,500–2,500, older R22 systems can cost more.",
          "If a technician quotes 'full service' at ₹1,200 without explaining what's included, ask for the breakdown in writing. Reputable professionals are happy to split it: servicing / deep clean / gas / parts.",
        ],
      },
      {
        h2: "When is gas refill actually needed?",
        paras: [
          "Gas doesn't get 'used up' like petrol — a leaking AC is the only reason cooling drops from low refrigerant. If your AC cooled fine last season and slowly weakened, ask the technician to check for leaks before topping up. A top-up on a leaking system is money poured into a bucket with a hole: the gas escapes within weeks and you pay again.",
          "A good professional will measure pressures, find the joint or coil leak, fix or braze it, vacuum the lines, and then refill. That's a 2-hour job and worth every rupee of the ₹2,000–3,000 it costs.",
        ],
      },
      {
        h2: "How often should you service your AC?",
        paras: [
          "For most Indian homes: basic servicing every 4–6 months, deep cleaning once a year before summer. If you live near the coast (Mumbai, Chennai, Kochi) or on a dusty road, double the frequency — salt and dust destroy coils faster. Window ACs follow the same schedule at roughly two-thirds the cost.",
          "Skipping servicing doesn't just risk breakdowns. A dirty AC can consume 15–25% more electricity. One servicing often pays for itself in a single summer's power bill.",
        ],
      },
      {
        h2: "Booking a verified technician",
        paras: [
          "On GlobalFix you can compare verified AC technicians in your city, see upfront prices and real ratings from completed jobs, and track your professional's arrival live. Every job starts with an OTP-verified handover, so you always know exactly who entered your home.",
        ],
      },
    ],
  },
  {
    slug: "signs-ac-needs-servicing",
    title: "10 Signs Your AC Needs Servicing (Before Summer Makes It Worse)",
    description:
      "Weak airflow, strange smells, water leaks and rising bills — the 10 warning signs your air conditioner needs a technician, and which ones can't wait.",
    date: "2026-12-08",
    readTime: 5,
    tag: "AC Repair",
    related: ["ac-repair-in-pune", "ac-repair-in-hyderabad", "ac-repair-in-chennai"],
    sections: [
      {
        h2: "The signs you shouldn't ignore",
        paras: [
          "1. Weak airflow from the vents — usually a clogged filter or a failing blower motor. 2. Warm air — low refrigerant, a stuck compressor or a thermostat fault. 3. Water dripping from the indoor unit — a blocked drain pipe, the most common and cheapest repair there is. 4. Ice on the copper pipes — restricted airflow or low gas; switch the AC off before it floods your compressor.",
          "5. Musty or burning smells — mould in the blower or, worse, melting insulation near the electricals. 6. Loud grinding or rattling — a bearing on its way out; catching it early turns a ₹500 job into a ₹5,000 one. 7. The AC starts and stops constantly — dirty coils or a failing capacitor. 8. Your power bill jumped — the AC is working overtime, usually because of dirt. 9. Uneven cooling between rooms. 10. It's simply been over a year — even a perfectly-running AC needs its coils washed.",
        ],
      },
      {
        h2: "Which ones can wait a week (and which can't)",
        paras: [
          "Reduced airflow and slight smells can wait for a scheduled slot. Water leaks and ice should be addressed within days — water damage compounds. Burning smells, buzzing from the outdoor unit or tripping breakers mean switch the AC off at the mains and book someone today: those are electrical faults, not cooling problems.",
        ],
      },
      {
        h2: "What a proper service visit looks like",
        paras: [
          "A verified technician should: wash or replace the filters, clean the indoor coils and blower wheel, flush the drain, wash the outdoor condenser coils, check refrigerant pressure and electrical connections, and test cooling before leaving. The whole visit takes 45–60 minutes for a split AC.",
          "When you book through GlobalFix, the professional's ID is verified, their arrival is confirmed by GPS, and the job only starts with your OTP — so the person at your door is exactly the person you booked.",
        ],
      },
    ],
  },
  {
    slug: "when-to-call-an-electrician",
    title: "DIY or Call an Electrician? The Safety Checklist Every Homeowner Needs",
    description:
      "Which electrical jobs are safe to do yourself, which need a professional, and the warning signs that mean switch off the mains and call someone today.",
    date: "2026-12-05",
    readTime: 6,
    tag: "Electrician",
    related: ["electrician-in-delhi", "electrician-in-bengaluru", "electrician-in-ahmedabad"],
    sections: [
      {
        h2: "Safe for DIY (with power OFF)",
        paras: [
          "Replacing a burned-out bulb, obviously. Changing a plug top on an appliance cord, replacing a switch plate cover, or resetting a tripped MCB in your distribution board — all fine if you switch off the circuit first and dry your hands. Even replacing a tube light choke or a fan capacitor is manageable if you're comfortable with a screwdriver and have turned off the supply at the board, not just the switch.",
        ],
      },
      {
        h2: "Call a professional — always",
        paras: [
          "Anything inside the distribution board (MCB/RCCB wiring), new wiring for sockets or lights, anything involving the main supply, fixing shocks from taps or appliances, and any job in a bathroom or kitchen near water. Indian homes at 230V don't forgive mistakes — and beyond your own safety, faulty DIY wiring can void insurance and fail society audits.",
          "If breakers trip repeatedly, if you feel a tingle from a tap or washing machine, or if you smell something hot near a socket — turn off the mains and book an electrician the same day. These are symptoms of leakage current or a failing connection, both genuine fire risks.",
        ],
      },
      {
        h2: "Five questions to ask before hiring anyone",
        paras: [
          "1. What exactly will you check? (A pro diagnoses before replacing.) 2. Is the quote for labour or does it include materials? 3. Will you show me the fault after fixing? 4. Do you warranty the repair? 5. Can you share your ID? On GlobalFix the ID check happens before you ever meet — every professional is verified before they can accept jobs, and their ratings come only from completed bookings.",
        ],
      },
    ],
  },
  {
    slug: "leaking-tap-quick-fixes",
    title: "Leaking Tap? 5 Things to Check Before Your Plumber Arrives",
    description:
      "Stop the drip tonight: close the right valve, identify your tap type, and know the parts most likely to blame — so the plumber's visit costs less.",
    date: "2026-12-02",
    readTime: 4,
    tag: "Plumbing",
    related: ["plumber-in-mumbai", "plumber-in-surat", "plumber-in-lucknow"],
    sections: [
      {
        h2: "First, stop the flood risk",
        paras: [
          "Close the angle valve under the sink or behind the toilet — one quarter-turn clockwise. If the leak is from a burst pipe or the valve itself is stuck, close the main stopcock (usually near the water meter or in the utility area) and open a downstairs tap to drain pressure. A bucket and an old towel buy you calm.",
        ],
      },
      {
        h2: "Identify your tap — it decides the fix",
        paras: [
          "Indian homes mostly have four types: pillar taps (single spout, basin), wall mixers (hot/cold lever), diverter taps (bath + hand shower) and sink mono-blocks. A drip from the spout usually means a worn washer or ceramic cartridge; a leak under the handle means the O-rings or the spindle packing. Knowing the type — take a photo — lets the plumber arrive with the right spare, which often turns a two-visit job into one.",
        ],
      },
      {
        h2: "The parts most likely to blame",
        paras: [
          "In order of probability: rubber washer (₹10–30), ceramic cartridge (₹80–400 depending on brand), O-rings (₹20), floating valve in flush tanks, and — in older buildings — the threaded body itself corroded. If your tap is a cheap unbranded one over ten years old, replacing the whole tap (₹300–800 for decent brands) is often cheaper than chasing parts.",
          "A dripping hot-water tap costs you double: the geyser reheats water that's slowly draining away. Fix drips within the week — a tap dripping once per second wastes over 20 litres a day.",
          "When you do book a plumber, GlobalFix shows you their price upfront and their ratings from real completed jobs — so a ₹300 washer change never mysteriously becomes a ₹1,500 'overhaul'.",
        ],
      },
    ],
  },
  {
    slug: "deep-cleaning-checklist",
    title: "The Room-by-Room Deep Cleaning Checklist (That Actually Works)",
    description:
      "What professional deep cleaners do differently: the order, the often-forgotten spots, and how often each task truly needs doing in Indian homes.",
    date: "2026-11-28",
    readTime: 7,
    tag: "Home Cleaning",
    related: ["home-cleaning-in-hyderabad", "home-cleaning-in-pune", "home-cleaning-in-kolkata"],
    sections: [
      {
        h2: "The order that saves hours",
        paras: [
          "Top to bottom, far to near, dry to wet. Dust ceiling fans, AC vents and cobra fixtures first so the debris falls onto surfaces you haven't cleaned yet. Vacuum or sweep last, after everything has settled. Clean the kitchen and bathrooms last so wet floors have time to dry while you finish — and never mop yourself into a corner.",
        ],
      },
      {
        h2: "The forgotten spots (where the dirt actually lives)",
        paras: [
          "Ceiling fan blades and the tops of wardrobes and door frames — the biggest dust traps in Indian homes. Behind the fridge and under the gas stove. Tile grout lines and the floor drain rims in bathrooms. Window tracks and mosquito-net meshes. Switchboard plates and door handles — the highest-touch, least-cleaned surfaces in the house. The washing machine's detergent drawer and door gasket, which quietly grow mould.",
        ],
      },
      {
        h2: "How often each task really needs doing",
        paras: [
          "Weekly: floors, bathrooms, kitchen counters, bed sheets. Monthly: fans, windows, inside the fridge, grout scrub. Quarterly: mattresses (vacuum + sun), sofa deep-vacuum, behind large appliances. Yearly: full professional deep clean — sofa shampoo, kitchen degrease, bathroom descale. In dusty cities or homes with pets/kids, halve those intervals.",
          "A professional deep clean for a 2BHK typically takes a 2-person crew 4–6 hours and runs ₹1,500–3,000 depending on the city and sofa/bathroom add-ons. On GlobalFix you see the price before you book, and cleaners are ID-verified before they reach your door.",
        ],
      },
    ],
  },
  {
    slug: "choose-carpenter-wardrobe",
    title: "Choosing a Carpenter for Wardrobe Work: What to Ask Before You Pay",
    description:
      "Plywood grades, hinges, finishes and the payment schedule that protects you — the questions that separate a good carpenter from an expensive lesson.",
    date: "2026-11-25",
    readTime: 6,
    tag: "Carpentry",
    related: ["carpenter-in-pune", "carpenter-in-jaipur", "carpenter-in-guwahati"],
    sections: [
      {
        h2: "Materials: where wardrobes are won or lost",
        paras: [
          "Ask specifically for BWP (boiling water proof) grade plywood — ISI 710 branded — for wardrobe bodies, especially in humid cities. Carcass in 19mm ply, shutter in 19mm or 17mm; avoid MDF for anything load-bearing. For shutters, laminate or acrylic finish over ply outlasts membrane and paint. Hinges and channels: ask the brand of the soft-close hinges and drawer channels by name — hardware is where budget builds quietly cheat.",
        ],
      },
      {
        h2: "The questions that reveal a professional",
        paras: [
          "1. Will you give me a drawing with dimensions before starting? 2. Is the quote per sq.ft or per item — and what exactly does it include (hardware? handles? internal shelves?). 3. What's your payment schedule? Never pay more than 30–40% upfront; milestones tied to material delivery and shutter fitting protect both sides. 4. How do you finish the edges — edge banding machine or hand-applied tape? Machine-banded edges survive years; hand tape peels in one summer.",
        ],
      },
      {
        h2: "Repairs vs new builds",
        paras: [
          "Not every wardrobe problem needs a rebuild. Sticky shutters are usually hinge alignment; sagging shelves are 19mm-plies fixed with proper supports; a damp-smelling wardrobe is a wall-seepage problem that no carpenter fix will outlast. Describe the symptom, not the solution you've guessed, and let a professional diagnose.",
          "GlobalFix lists carpenters in your city with upfront starting prices, verified IDs and ratings from completed jobs — compare a few before you commit your bedroom to someone.",
        ],
      },
    ],
  },
  {
    slug: "wall-painting-prep-guide",
    title: "Interior Painting: How to Prep Your Walls the Right Way",
    description:
      "The prep work that decides whether your paint job lasts 8 years or 2: putty, primer, seepage fixing and the order a professional painter follows.",
    date: 2026-11-22, 
    readTime: 5,
    tag: "Painting",
    related: ["painting-in-chennai", "painting-in-coimbatore", "painting-in-bhubaneswar"],
    sections: [
      {
        h2: "90% of paint failures are prep failures",
        paras: [
          "Peeling, patchiness and damp blooms almost always trace back to skipped steps, not bad paint. The professional order: fix the cause of any seepage first (painting over damp is painting a timer), scrape loose paint, fill cracks and holes with crack-filler putty, apply wall putty on fresh or repaired plaster, sand smooth, then one coat of primer — and only then two finish coats.",
        ],
      },
      {
        h2: "Putty, primer and paint — what each actually does",
        paras: [
          "Putty is the leveler; it fills and smooths but has no adhesive strength over damp or dust. Primer is the bond layer — it seals the porous surface so the finish coat doesn't soak in unevenly (that's what causes patchy walls). Two thin coats beat one thick coat every time; thick coats sag and take weeks to fully cure.",
          "Water-based emulsions need 4–6 hours between coats; keep windows open for airflow. Washable sheen emulsions cost 20–30% more than matt but survive Indian households — especially kitchens and kids' rooms.",
        ],
      },
      {
        h2: "What a 2BHK repaint should cost",
        paras: [
          "Ballpark 2026: ₹18,000–35,000 for a 2BHK repaint (existing paint in decent shape, one putty pass, primer + two emulsion coats) depending on city and paint brand. Repainting after 5+ years with heavy putty and seepage repairs can double that. Always get the scope in writing: how many coats, which brand and shade, who moves furniture, and who cleans up.",
          "On GlobalFix, painters are ID-verified with upfront prices and reviews from real bookings — and you can watch them arrive on the live map once your job is accepted.",
        ],
      },
    ],
  },
  {
    slug: "marketplace-vs-local-pro",
    title: "Booking Platforms vs Finding a Local Pro Yourself: An Honest Comparison",
    description:
      "What marketplace verification actually protects you from, what it can't, and when calling your neighbourhood handyman is still the right call.",
    date: "2026-11-18",
    readTime: 5,
    tag: "Guides",
    related: ["electrician", "plumber", "ac-repair"],
    sections: [
      {
        h2: "What a marketplace genuinely protects you from",
        paras: [
          "The unknown-person problem. On a platform like GlobalFix, the professional's government ID is verified before they can accept a single job, their arrival at your door is GPS-confirmed, the job only starts when you share an OTP, and reviews can only come from completed bookings — no random 5-star inflation. Photos before and after, plus a final bill, create a record if anything goes wrong.",
          "You also get price visibility: starting prices and real final bills, not whatever the conversation on your doorstep produces.",
        ],
      },
      {
        h2: "What it can't protect you from",
        paras: [
          "Honest limits: verification confirms identity, not skill — that's what ratings and job history are for, but a new professional starts with neither. Platform fees are real and included in pricing. And if you already have a trusted family electrician of 15 years, no platform needs to replace that relationship — marketplaces are for when you don't have one, are new to a city, or need someone today.",
        ],
      },
      {
        h2: "When calling a local pro yourself is still right",
        paras: [
          "If you have a trusted regular, stay loyal. When you're trying someone new — a city you've just moved to, an emergency at 9pm, a first-time booking in a new building — the verification, live tracking and receipt trail are worth a lot. That's precisely the gap GlobalFix was built for: the first booking with a stranger becomes as safe as the tenth with your regular.",
        ],
      },
    ],
  },
  {
    slug: "otp-verified-home-services",
    title: "OTP-Verified Home Services: Why That Little Code Matters",
    description:
      "How OTP-verified arrivals, GPS confirmation and photo evidence turn a stranger-at-your-door situation into a recorded, accountable job.",
    date: "2026-11-15",
    readTime: 4,
    tag: "Trust & Safety",
    related: ["electrician-in-mumbai", "home-cleaning-in-bengaluru", "plumber-in-delhi"],
    sections: [
      {
        h2: "The problem with 'someone is coming between 10 and 1'",
        paras: [
          "Traditional home services run on verbal promises: a name, a phone number, a vague window. You open your door to someone you can't verify, pay a price negotiated on the spot, and have no record if something's off. Most visits are fine — but the system has no protection when they're not.",
        ],
      },
      {
        h2: "How GlobalFix jobs actually work",
        paras: [
          "When you book, the professional is ID-verified before they can accept. On arrival, they confirm their location by GPS — the platform knows they're actually at your address. They take an identity selfie in uniform. Then, and only then, you share a 6-digit start OTP that only your booking displays. The job literally cannot begin without you, informed and consenting.",
          "During the job you can watch their live location, chat in-app, and see before/after photos. At the end, a second OTP confirms completion against a final bill you approve. Every step creates a record — arrival time, duration, photos, amount.",
        ],
      },
      {
        h2: "What this means in practice",
        paras: [
          "No random substitution of technicians. No 'I was here, you weren't' disputes. No price invented at the doorstep. And for professionals: a verified record of honest work that builds their rating and future business. Trust, made mechanical — so it doesn't depend on luck.",
        ],
      },
    ],
  },
  {
    slug: "questions-before-hiring-home-pro",
    title: "5 Questions to Ask Before Hiring Any Home Service Professional",
    description:
      "The pre-hiring checklist that saves money and headaches — whether you book through an app or find someone yourself.",
    date: "2026-11-12",
    readTime: 4,
    tag: "Guides",
    related: ["ac-repair-in-nagpur", "carpenter-in-indore", "painting-in-vadodara"],
    sections: [
      {
        h2: "Ask these five — every time",
        paras: [
          "1. What exactly is included in this price? Get parts, labour and visit charges separated. 2. Who is coming — the person I'm speaking to, or someone else? Many 'companies' subcontract. 3. What happens if the problem returns in a week — is there a warranty on the repair? 4. Can you share your ID or verification? A professional with nothing to hide never hesitates. 5. How will I know when you've arrived?",
        ],
      },
      {
        h2: "The answers that should make you walk away",
        paras: [
          "Refusal to give a price range before visiting. 'We'll see after opening it' as the entire quote. Insisting on full payment upfront. Vagueness about who exactly will enter your home. And any pressure to decide immediately — genuine professionals don't need the trick.",
        ],
      },
      {
        h2: "How a booking platform answers these for you",
        paras: [
          "On GlobalFix, the answers come standard: upfront starting prices, the verified professional's own profile with ratings from completed jobs, ID verification handled at registration, live GPS so 'when will they arrive' is a map question, and payment only after the job — online or cash — with a digital receipt.",
          "That's the deal: spend the five questions when you hire off-platform; on GlobalFix, they're already answered before you book.",
        ],
      },
    ],
  },
];

export const getPost = (slug) => BLOG_POSTS.find((p) => p.slug === slug);
