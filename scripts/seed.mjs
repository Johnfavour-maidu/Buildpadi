// Sample data for a fresh Buildpadi database (preview mode).
// Every account created here has is_sample = true and is shown as a sample in the app.
// Sample accounts cannot log in: their password is a random value nobody knows.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";

const here = dirname(fileURLToPath(import.meta.url));
const LIB = JSON.parse(readFileSync(join(here, "..", "src", "lib", "photo-library.json"), "utf8"));
const img = (key) => {
  const p = LIB[key];
  if (!p) throw new Error(`Unknown photo key ${key}`);
  return `https://images.unsplash.com/photo-${p[0]}?auto=format&fit=crop&w=800&q=70`;
};

// Small deterministic random helper so the sample data is the same every time.
let s = 42;
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const between = (a, b) => Math.round(a + rnd() * (b - a));
const daysAgo = (d) => new Date(Date.now() - d * 86400000);
const isoDate = (d) => d.toISOString().slice(0, 10);

export async function buildSeed() {
  const hash = bcrypt.hashSync(randomUUID() + randomUUID(), 8);
  const users = [];
  const verifications = [];
  const addUser = (name, role, city, emailKey) => {
    const id = randomUUID();
    users.push({
      id,
      name,
      email: `${emailKey}@sample.buildpadi.ng`,
      phone: null,
      password_hash: hash,
      role,
      city,
      is_sample: true,
      created_at: daysAgo(between(30, 400)),
    });
    return id;
  };
  const verify = (userId, type, label) =>
    verifications.push({ id: randomUUID(), user_id: userId, type, label, status: "verified", verified_at: daysAgo(between(5, 200)) });

  /* ---------- Clients (sample reviewers and buyers) ---------- */
  const clientNames = [
    ["Tolu Adebayo", "Lagos"], ["Chiamaka Eze", "Enugu"], ["Ibrahim Musa", "Kano"], ["Funmi Ogunleye", "Ibadan"],
    ["Emeka Nwosu", "Port Harcourt"], ["Aisha Bello", "Abuja"], ["Segun Alabi", "Lagos"], ["Ngozi Okeke", "Abuja"],
    ["Yusuf Danjuma", "Kano"], ["Kemi Ajayi", "Lagos"], ["Obinna Uche", "Enugu"], ["Hauwa Sani", "Abuja"],
    ["Bisi Oladipo", "Ibadan"], ["Tamuno Briggs", "Port Harcourt"], ["Uchenna Obi (UK)", "Lagos"], ["Dayo Fashola (USA)", "Abuja"],
  ];
  const clients = clientNames.map(([n, c], i) => addUser(n, "client", c, `client${i + 1}`));

  /* ---------- Suppliers ---------- */
  const supplierData = [
    ["Adeyemi Building Supplies", "Lagos", "Ikeja, Lagos", "Cement, blocks, sand and granite delivered across mainland Lagos."],
    ["Okafor & Sons Building Materials", "Enugu", "Ogbete Main Market, Enugu", "Family business supplying cement, rods and roofing since 1998."],
    ["Garki Cement Depot", "Abuja", "Garki Area 11, Abuja", "Major cement distributor for the FCT, with same-week delivery."],
    ["Rivers Steel & Roofing", "Port Harcourt", "Trans-Amadi, Port Harcourt", "Iron rods, steel pipes and long-span roofing."],
    ["Oluyole Blocks Industry", "Ibadan", "Oluyole Estate, Ibadan", "Machine-vibrated sandcrete blocks and paving stones."],
    ["Kano Builders Mart", "Kano", "Kofar Ruwa, Kano", "Building materials, plumbing and sanitary wares for the North."],
    ["Lekki Tiles & Sanitary", "Lagos", "Lekki Phase 1, Lagos", "Tiles, marble, granite and bathroom fittings."],
    ["Wuse Electrical World", "Abuja", "Wuse Zone 3, Abuja", "Cables, breakers, solar systems and smart meters."],
    ["Trans-Amadi Timber Market", "Port Harcourt", "Trans-Amadi, Port Harcourt", "Timber, boards, doors and windows."],
    ["Ikorodu Paint & Finishes", "Lagos", "Ikorodu Road, Lagos", "Paints, putty and decorating tools."],
  ];
  const supplierProfiles = [];
  const suppliers = supplierData.map(([name, city, address, description], i) => {
    const id = addUser(name, "supplier", city, `supplier${i + 1}`);
    supplierProfiles.push({ user_id: id, business_name: name, city, address, whatsapp: null, description });
    verify(id, "business", "CAC registered");
    if (i % 3 !== 2) verify(id, "site_visit", "Store visited by Buildpadi");
    return id;
  });

  /* ---------- Materials: 10 per category ---------- */
  // [name, unit, price, photo, supplierIndexes, extra]
  const M = {
    "cement-concrete": [
      ["Dangote 3X cement 42.5R (50kg)", "bag", 10500, "cement_stack", { tested: "Strength test passed" }],
      ["BUA cement 42.5 (50kg)", "bag", 10200, "cement_sacks", { tested: "Strength test passed" }],
      ["Lafarge Elephant cement 42.5 (50kg)", "bag", 10800, "cement_white"],
      ["Lafarge Supaset cement 42.5R (50kg)", "bag", 11200, "cement_stack"],
      ["White cement (40kg)", "bag", 16500, "cement_white"],
      ["Ready-mix concrete, grade C25", "m³", 118000, "readymix2"],
      ["Ready-mix concrete, grade C30", "m³", 126000, "concrete_pour2"],
      ["Tile adhesive (20kg)", "bag", 7500, "cement_sacks"],
      ["Waterproofing cement additive (5L)", "gallon", 9800, "concrete_pour"],
      ["Plastering mortar mix (25kg)", "bag", 6200, "plaster"],
    ],
    "blocks-bricks": [
      ["9-inch hollow sandcrete block", "piece", 750, "block_wall", { tested: "Block crush test passed" }],
      ["6-inch hollow sandcrete block", "piece", 620, "blocks_grey"],
      ["9-inch solid sandcrete block", "piece", 900, "blocks_grey"],
      ["5-inch partition block", "piece", 520, "block_wall"],
      ["Burnt clay bricks", "piece", 280, "bricks_red"],
      ["Perforated clay bricks", "piece", 320, "bricks_holes"],
      ["Interlocking compressed earth blocks", "piece", 450, "earth_blocks", { smart: ["Blocks lock together like puzzle pieces, so walls go up faster with much less cement and mortar.", "Can cut cement use on walls by up to half", "mason"] }],
      ["Face bricks (decorative)", "piece", 450, "bricks_pile"],
      ["Interlocking paving stones, 60mm", "m²", 9500, "pavers"],
      ["Rectangular paving stones, 80mm", "m²", 11500, "pavers2"],
    ],
    steel: [
      ["Iron rod 8mm (12m length)", "length", 4300, "rebar_coil"],
      ["Iron rod 10mm (12m length)", "length", 6800, "rebar_ribbed"],
      ["Iron rod 12mm (12m length)", "length", 9800, "rebar_bundle", { tested: "Tensile test passed" }],
      ["Iron rod 16mm (12m length)", "length", 17500, "rebar_bundles", { tested: "Tensile test passed" }],
      ["Iron rod 20mm (12m length)", "length", 27500, "rebar_stack"],
      ["Iron rod 25mm (12m length)", "length", 43000, "rebar_ribbed"],
      ["Binding wire (20kg roll)", "roll", 32000, "wire_lot"],
      ["BRC wire mesh, A142 sheet", "sheet", 38000, "mesh"],
      ["Galvanised steel pipe 2-inch (6m)", "length", 21000, "steel_pipes2"],
      ["Steel I-beam 150mm (6m)", "length", 145000, "beams"],
    ],
    "sand-granite": [
      ["Sharp sand, 20-ton tipper", "trip", 185000, "sand_piles"],
      ["Sharp sand, 10-ton tipper", "trip", 105000, "tipper2"],
      ["Plaster (soft) sand, 20-ton tipper", "trip", 160000, "gravel_piles"],
      ["Granite 3/4 inch, 30-ton trailer", "trip", 520000, "gravel"],
      ["Granite 1/2 inch, 30-ton trailer", "trip", 540000, "rocks2"],
      ["Granite chippings 1/4 inch, 20-ton", "trip", 380000, "gravel"],
      ["Laterite filling, 20-ton tipper", "trip", 120000, "soil"],
      ["Hardcore stone base, 20-ton", "trip", 210000, "rocks"],
      ["Quarry dust, 20-ton", "trip", 175000, "quarry"],
      ["Gravel / pebbles, 10-ton tipper", "trip", 145000, "tipper"],
    ],
    roofing: [
      ["Aluminium long-span roofing sheet, 0.45mm", "m²", 6800, "roof_grey"],
      ["Aluminium long-span roofing sheet, 0.55mm", "m²", 8200, "roof_corr"],
      ["Stone-coated roof tiles, Milano profile", "sheet", 9500, "rooftile_dark"],
      ["Stone-coated roof tiles, Bond profile", "sheet", 9200, "roof_metal"],
      ["Clay roof tiles", "piece", 650, "rooftile_brown"],
      ["Corrugated zinc roofing sheets (bundle)", "bundle", 85000, "roof_red"],
      ["Roof fixing screws (box of 250)", "box", 12000, "roof_install"],
      ["Treated roofing timber 2x4 (12ft)", "piece", 4800, "truss"],
      ["Heat-reflecting roof coating (20L)", "bucket", 78000, "bucket", { smart: ["A white coating rolled onto the roof that bounces sunlight away, so rooms underneath stay cooler.", "Rooms can be several degrees cooler, with less spent on fans and AC", "painter"] }],
      ["Roof underlay felt (roll)", "roll", 42000, "rooftile_brown2"],
    ],
    "tiles-finishes": [
      ["60×60 porcelain floor tile", "m²", 14500, "floor_tiles"],
      ["60×120 polished porcelain tile", "m²", 21000, "marble_floor"],
      ["40×40 ceramic floor tile", "m²", 7800, "checker"],
      ["30×60 ceramic wall tile", "m²", 8500, "subway"],
      ["Glass mosaic tiles (sheet)", "sheet", 4200, "mosaic"],
      ["Carrara white marble slab", "m²", 65000, "marble_veins"],
      ["Black granite slab", "m²", 58000, "marble_black"],
      ["Granite kitchen countertop (supply & fit)", "m", 85000, "countertop"],
      ["POP ceiling (supply & fix)", "m²", 6500, "ceiling"],
      ["Patterned encaustic tiles", "m²", 18000, "colour_tiles"],
    ],
    plumbing: [
      ["PVC pipe 4-inch (6m)", "length", 9500, "pvc_pile"],
      ["PPR water pipe 1-inch (4m)", "length", 4800, "pipes_wall"],
      ["Water storage tank, 2000 litres", "piece", 260000, "tanks"],
      ["Water storage tank, 1000 litres", "piece", 145000, "tanks_stand"],
      ["Close-coupled WC, complete set", "set", 115000, "toilet"],
      ["Wall-hung WC with soft-close seat", "set", 165000, "toilet2"],
      ["Wash hand basin with pedestal", "set", 65000, "sink"],
      ["Stainless rain shower head", "piece", 38000, "shower"],
      ["Chrome basin mixer tap", "piece", 28000, "faucet"],
      ["Water tank level and leak sensor", "piece", 42000, "tanks_stand", { smart: ["Shows how much water is in your tank on your phone and warns you about leaks or overflow.", "Stops wasted water and pumping fuel", "plumber"] }],
    ],
    electrical: [
      ["2.5mm² single-core cable (100m)", "roll", 68000, "cable_roll"],
      ["1.5mm² single-core cable (100m)", "roll", 46000, "wires"],
      ["4mm² twin cable (100m)", "roll", 125000, "wire_bundle"],
      ["12-way distribution board with breakers", "piece", 58000, "breakers"],
      ["32A circuit breaker (MCB)", "piece", 4500, "switchbox"],
      ["13A double socket outlet", "piece", 3800, "socket"],
      ["LED bulb 12W (pack of 10)", "pack", 18000, "bulb"],
      ["Prepaid smart meter, single phase", "piece", 95000, "emeter", { smart: ["Lets you buy electricity in advance and see exactly how much each day uses, from your phone.", "No more estimated bills", "electrician"] }],
      ["Solar panel kit, 3kW with inverter", "kit", 3200000, "solar_roof", { smart: ["Panels on your roof make electricity from sunlight; the inverter powers the house and charges batteries.", "Cuts generator fuel spending sharply", "electrician"] }],
      ["Lithium inverter battery, 5kWh", "piece", 1850000, "storage", { smart: ["Stores power from solar or the grid and runs the house quietly during outages.", "Fewer generator hours", "electrician"] }],
    ],
    wood: [
      ["Marine board 3/4 inch", "sheet", 26000, "boards"],
      ["Plywood 1/2 inch", "sheet", 15500, "board"],
      ["Chipboard 18mm", "sheet", 14000, "particle"],
      ["Hardwood plank 2x12 (12ft)", "piece", 9500, "wood_pile"],
      ["Roofing timber 2x3 (12ft)", "piece", 3200, "wood_pile"],
      ["Solid wood panel door", "piece", 185000, "door_brown"],
      ["Security steel-wood door, 4-panel", "piece", 320000, "door_black"],
      ["Aluminium sliding window", "m²", 55000, "alu_window"],
      ["Wooden casement window", "piece", 75000, "wood_window"],
      ["Smart door lock with keypad", "piece", 145000, "smartlock", { smart: ["Open the door with a code or your phone. You can give workers a code that stops working later.", "No lost keys or lock changes", "carpenter"] }],
    ],
    paint: [
      ["Emulsion paint (20L)", "bucket", 45000, "paint_lot"],
      ["Premium emulsion paint (20L)", "bucket", 68000, "paint_shelf"],
      ["Textured paint / Texcote (20L)", "bucket", 72000, "paint_open"],
      ["Gloss paint (4L)", "gallon", 18500, "paint_shelf"],
      ["Wall putty / skim coat (20kg)", "bag", 9500, "plaster"],
      ["Primer sealer (20L)", "bucket", 38000, "bucket"],
      ["Exterior weatherguard paint (20L)", "bucket", 82000, "painting"],
      ["Paint roller set", "set", 6500, "rollers"],
      ["Paint brush set (5 pieces)", "set", 4500, "brush"],
      ["Spray paint 400ml (pack of 6)", "pack", 15000, "spraycans"],
    ],
  };
  const SUPPLIERS_BY_CAT = {
    "cement-concrete": [0, 2, 4, 5], "blocks-bricks": [4, 0, 1], steel: [3, 1, 5], "sand-granite": [0, 2, 5, 3],
    roofing: [3, 1], "tiles-finishes": [6], plumbing: [6, 5], electrical: [7], wood: [8], paint: [9, 0],
  };
  const products = [];
  for (const [category, list] of Object.entries(M)) {
    list.forEach(([name, unit, price, photo, extra = {}], i) => {
      const supIdx = SUPPLIERS_BY_CAT[category][i % SUPPLIERS_BY_CAT[category].length];
      products.push({
        id: randomUUID(),
        supplier_id: suppliers[supIdx],
        category,
        name,
        unit,
        price_naira: price,
        stock: i % 7 === 3 ? between(5, 18) : between(40, 900),
        description: `${name}. Sold by ${supplierData[supIdx][0]} in ${supplierData[supIdx][1]}. Delivery to site can be arranged when you order.`,
        image_url: img(photo),
        active: true,
        tested: Boolean(extra.tested),
        tested_note: extra.tested ?? null,
        is_smart: Boolean(extra.smart),
        smart_benefit: extra.smart?.[0] ?? null,
        smart_savings: extra.smart?.[1] ?? null,
        install_trade: extra.smart?.[2] ?? null,
        created_at: daysAgo(between(1, 120)),
      });
    });
  }

  /* ---------- Price tracker (8 weeks, sample) ---------- */
  const BASE = { "cement-50kg": 10400, "rod-12mm": 9700, "rod-16mm": 17300, "block-9in": 740, "block-6in": 610, "sharp-sand": 180000, granite: 515000, "roofing-sheet": 6700 };
  const CITY_FACTOR = { Lagos: 1.04, Abuja: 1.06, "Port Harcourt": 1.05, Ibadan: 0.97, Enugu: 0.99, Kano: 0.98 };
  const pricePoints = [];
  for (const [material, base] of Object.entries(BASE)) {
    for (const [city, f] of Object.entries(CITY_FACTOR)) {
      for (let w = 7; w >= 0; w--) {
        const drift = 1 - w * 0.008 + (rnd() - 0.5) * 0.02;
        pricePoints.push({
          id: randomUUID(),
          material,
          city,
          price_naira: Math.round((base * f * drift) / 10) * 10,
          recorded_on: isoDate(daysAgo(w * 7)),
          source: "demo",
        });
      }
    }
  }

  /* ---------- Equipment: 50 machines ---------- */
  const ownerData = [
    ["Lagos Plant Hire", "Lagos"], ["Capital Equipment Rentals", "Abuja"], ["Garden City Plant Hire", "Port Harcourt"],
    ["Coal City Tools & Hire", "Enugu"], ["Sahel Machinery Rentals", "Kano"], ["Oyo Tools Hire", "Ibadan"],
  ];
  const owners = ownerData.map(([name, city], i) => {
    const id = addUser(name, "supplier", city, `rentals${i + 1}`);
    supplierProfiles.push({ user_id: id, business_name: name, city, address: city, whatsapp: null, description: `Equipment hire in ${city}.` });
    verify(id, "business", "CAC registered");
    return id;
  });
  // [name, category, daily rate, photo, operator daily rate or 0]
  const EQ = [
    ["Diesel concrete mixer, 1 bag", "concrete-mixer", 25000, "eq_mixer1", 0],
    ["Electric concrete mixer, half bag", "concrete-mixer", 18000, "eq_mixer3", 0],
    ["Concrete mixer with hopper, 2 bags", "concrete-mixer", 45000, "eq_mixer4", 15000],
    ["Petrol mini concrete mixer", "concrete-mixer", 15000, "eq_mixer1", 0],
    ["Concrete mixer truck, 6m³", "concrete-mixer", 350000, "eq_mixer5", 30000],
    ["Concrete mixer truck, 9m³", "concrete-mixer", 450000, "readymix2", 30000],
    ["Petrol poker vibrator", "vibrator-compactor", 12000, "eq_vib1", 0],
    ["Concrete screed and power float", "vibrator-compactor", 20000, "eq_vib2", 10000],
    ["Soil compactor, 10-ton", "vibrator-compactor", 250000, "eq_comp1", 25000],
    ["Double-drum road roller", "vibrator-compactor", 220000, "eq_roll1", 25000],
    ["Smooth-drum roller, 12-ton", "vibrator-compactor", 280000, "eq_roll2", 25000],
    ["Jumping jack rammer", "vibrator-compactor", 15000, "eq_vib3", 0],
    ["Frame scaffolding (per bay)", "scaffolding", 2500, "eq_scaf1", 0],
    ["Tube and coupler scaffolding (10 tubes)", "scaffolding", 3000, "eq_scaf3", 0],
    ["Mobile tower scaffold", "scaffolding", 15000, "eq_scaf2", 0],
    ["Steel Acrow props (set of 10)", "scaffolding", 4000, "eq_props", 0],
    ["Aluminium A-frame ladder, 12ft", "scaffolding", 5000, "eq_lad1", 0],
    ["Extension ladder, 24ft", "scaffolding", 7000, "eq_lad2", 0],
    ["Electric wet tile saw", "tile-tools", 15000, "eq_tile1", 0],
    ["Manual tile cutter, 1.2m", "tile-tools", 6000, "eq_tile3", 0],
    ["Tiling tool kit (trowels, spacers, levellers)", "tile-tools", 4000, "eq_tile2", 0],
    ["Angle grinder with diamond blade", "tile-tools", 5000, "eq_tile5", 0],
    ["Tile levelling system and suction lifters", "tile-tools", 5000, "tile_hold", 0],
    ["60 kVA soundproof diesel generator", "generator", 85000, "eq_gen5", 15000],
    ["100 kVA diesel generator", "generator", 140000, "eq_gen6", 15000],
    ["20 kVA diesel generator", "generator", 35000, "eq_gen1", 0],
    ["30 kVA diesel generator", "generator", 50000, "eq_gen1", 0],
    ["45 kVA silent generator", "generator", 65000, "eq_gen3", 15000],
    ["250 kVA industrial generator", "generator", 280000, "eq_gen7", 20000],
    ["20-ton crawler excavator", "excavator", 380000, "eq_exc1", 35000],
    ["30-ton crawler excavator", "excavator", 480000, "eq_exc2", 35000],
    ["Backhoe loader", "excavator", 220000, "eq_back", 30000],
    ["Wheel loader (payloader)", "excavator", 260000, "eq_load", 30000],
    ["Bulldozer, D6 class", "excavator", 420000, "eq_dozer", 35000],
    ["Skid steer loader", "excavator", 160000, "eq_skid", 25000],
    ["25-ton mobile crane", "crane", 550000, "eq_crane1", 40000],
    ["50-ton mobile crane", "crane", 850000, "eq_crane2", 45000],
    ["Tower crane (long hire)", "crane", 400000, "eq_tower", 40000],
    ["Forklift, 3-ton", "crane", 90000, "eq_fork", 20000],
    ["Articulated boom lift, 16m", "crane", 120000, "eq_boom", 20000],
    ["3-inch petrol water pump", "pump", 10000, "eq_gen2", 0],
    ["4-inch diesel dewatering pump", "pump", 25000, "eq_pump1", 0],
    ["Submersible borehole pump, 1.5hp", "pump", 12000, "eq_pump2", 0],
    ["Water hose set, 50m", "pump", 3000, "eq_hose1", 0],
    ["Delivery hose, 100m", "pump", 6000, "eq_hose2", 0],
    ["Cordless drill driver", "power-tools", 4000, "eq_drill1", 0],
    ["Rotary hammer drill (SDS)", "power-tools", 7000, "eq_drill2", 0],
    ["Circular saw", "power-tools", 6000, "eq_circ", 0],
    ["Mitre saw", "power-tools", 9000, "eq_miter", 0],
    ["Electric welding machine, 250A", "power-tools", 12000, "eq_weld2", 0],
  ];
  const equipment = EQ.map(([name, category, daily, photo, op], i) => {
    const owner = i % owners.length;
    return {
      id: randomUUID(),
      owner_id: owners[owner],
      name,
      category,
      city: ownerData[owner][1],
      daily_rate_naira: daily,
      weekly_rate_naira: Math.round((daily * 5.5) / 500) * 500,
      deposit_naira: Math.round((daily * (daily > 100000 ? 2 : 3)) / 500) * 500,
      operator_available: op > 0,
      operator_daily_naira: op > 0 ? op : null,
      description: `${name} for hire in ${ownerData[owner][1]}. Serviced before every hire. Delivery and pickup can be arranged.`,
      image_url: img(photo),
      active: true,
      created_at: daysAgo(between(1, 150)),
    };
  });

  /* ---------- Professionals: 50 ---------- */
  const PRO_NAMES = [
    "Adaeze Okonkwo", "Babatunde Lawal", "Chinedu Okafor", "Fatima Abubakar", "Olumide Bankole",
    "Ifeanyi Nnamdi", "Zainab Yusuf", "Kunle Adeyinka", "Amaka Obi", "Musa Garba",
    "Tunde Bakare", "Chioma Nwachukwu", "Abdullahi Umar", "Yetunde Ogundipe", "Ebuka Anyanwu",
    "Halima Idris", "Femi Olatunji", "Nkechi Chukwu", "Suleiman Aliyu", "Bolaji Akande",
    "Ikechukwu Ude", "Rukayat Salami", "Gbenga Afolabi", "Blessing Etim", "Aminu Shehu",
    "Damilola Oyelaran", "Chukwuemeka Agu", "Ronke Adewale", "Ibrahim Lawan", "Osagie Igbinedion",
    "Patience Akpan", "Lanre Olawale", "Uzoma Ihejirika", "Hadiza Mohammed", "Seun Adekunle",
    "Ekene Okoro", "Mariam Ladan", "Victor Ekpo", "Toyin Oduya", "Nnamdi Eze",
    "Bashir Usman", "Folake Adesina", "Kelechi Onyeka", "Samuel Danladi", "Ese Omoregie",
    "Rotimi Ajibola", "Grace Inyang", "Yakubu Bala", "Jide Ogunbiyi", "Ijeoma Nwafor",
  ];
  // trade, count, headline, years range, day rate range, qualifications, services, portfolio photos
  const TRADE_PLAN = [
    ["architect", 5, "Architect for homes, duplexes and estates", [6, 22], [60000, 150000],
      [["B.Arch Architecture", ["University of Lagos", "Ahmadu Bello University, Zaria", "Obafemi Awolowo University"]], ["Registered architect (ARCON)", ["Architects Registration Council of Nigeria"]], ["Member, Nigerian Institute of Architects", ["NIA"]]],
      ["House design", "Building approval drawings", "Interior layouts", "Site supervision"], ["wk_blue1", "wk_blue2", "wk_blue3", "hp1", "hp3"]],
    ["structural-engineer", 4, "Structural engineer: foundations, slabs and multi-storey checks", [7, 25], [70000, 160000],
      [["B.Eng Civil Engineering", ["University of Nigeria, Nsukka", "Federal University of Technology, Akure", "University of Ibadan"]], ["Registered engineer (COREN)", ["Council for the Regulation of Engineering in Nigeria"]], ["Member, Nigerian Society of Engineers", ["NSE"]]],
      ["Structural design", "Soil test review", "Integrity tests", "Site supervision"], ["wk_site", "wk_house3", "mesh", "concrete_pour"]],
    ["quantity-surveyor", 3, "Quantity surveyor: honest bills of quantities and cost control", [5, 20], [50000, 120000],
      [["B.Sc Quantity Surveying", ["Covenant University", "University of Lagos", "Federal University of Technology, Minna"]], ["Registered QS (QSRBN)", ["Quantity Surveyors Registration Board of Nigeria"]], ["Member, Nigerian Institute of Quantity Surveyors", ["NIQS"]]],
      ["Bills of quantities", "Cost estimates", "Valuations", "Contract advice"], ["wk_blue2", "wk_site"]],
    ["builder", 6, "Builder and contractor: foundation to finishing", [8, 25], [40000, 120000],
      [["B.Sc Building", ["University of Lagos", "Obafemi Awolowo University", "University of Jos"]], ["Registered builder (CORBON)", ["Council of Registered Builders of Nigeria"]], ["Member, Nigerian Institute of Building", ["NIOB"]]],
      ["Bungalows and duplexes", "Renovations", "Fences and gatehouses", "Project management"], ["wk_house1", "wk_house3", "wk_site", "hp13", "ng_house5", "wk_roof2"]],
    ["electrician", 5, "Electrician: house wiring, solar and inverter installs", [4, 18], [15000, 40000],
      [["Trade Test Grade I, Electrical Installation", ["Federal Ministry of Labour"]], ["NABTEB certificate, Electrical Installation", ["NABTEB"]], ["Solar PV installer training", ["Solar Energy Training Centre, Lagos", "NAPTIN"]]],
      ["House wiring", "Solar and inverter installs", "Distribution boards", "Fault finding"], ["wk_elec", "switchbox", "breakers", "solar_roof"]],
    ["plumber", 5, "Plumber: bathrooms, tanks, pumps and drainage", [4, 20], [15000, 35000],
      [["Trade Test Grade I, Plumbing and Pipe Fitting", ["Federal Ministry of Labour"]], ["NABTEB certificate, Plumbing", ["NABTEB"]]],
      ["Bathroom fitting", "Water tanks and pumps", "Leak repairs", "Drainage"], ["wk_bath1", "wk_bath2", "pipes_wall", "tanks"]],
    ["tiler", 4, "Tiler: floors, walls and marble", [3, 15], [15000, 35000],
      [["Trade Test Grade II, Tiling", ["Federal Ministry of Labour"]], ["Advanced tiling course", ["ITF Skills Centre"]]],
      ["Floor tiling", "Wall tiling", "Marble and granite", "Swimming pool tiles"], ["tile_floor", "marble_floor", "wk_bath2", "floor_tiles"]],
    ["mason", 4, "Bricklayer and mason: blockwork, plastering and screeding", [5, 22], [12000, 28000],
      [["Trade Test Grade I, Bricklaying and Concreting", ["Federal Ministry of Labour"]], ["NABTEB certificate, Block Laying", ["NABTEB"]]],
      ["Blockwork", "Plastering", "Screeding", "Fences"], ["mortar", "block_wall", "bricks_red"]],
    ["carpenter", 4, "Carpenter: roofing, doors, kitchens and wardrobes", [5, 20], [15000, 35000],
      [["Trade Test Grade I, Carpentry and Joinery", ["Federal Ministry of Labour"]], ["Furniture making certificate", ["ITF Skills Centre"]]],
      ["Roof trusses", "Doors and frames", "Kitchen cabinets", "Wardrobes"], ["wk_kitchen2", "door_brown", "wk_roof2", "truss"]],
    ["welder", 3, "Welder and iron bender: gates, railings and reinforcement", [5, 18], [15000, 35000],
      [["Trade Test Grade I, Welding and Fabrication", ["Federal Ministry of Labour"]], ["Coded welder certificate", ["Industrial Training Fund"]]],
      ["Gates and burglary proof", "Staircase railings", "Steel structures", "Iron bending"], ["wk_fence1", "eq_weld1", "beams"]],
    ["painter", 4, "Painter: interiors, exteriors and textured finishes", [3, 16], [12000, 30000],
      [["Trade Test Grade II, Painting and Decorating", ["Federal Ministry of Labour"]], ["Decorative finishes course", ["ITF Skills Centre"]]],
      ["Interior painting", "Exterior painting", "Texcote and screeding", "Wallpaper"], ["painting", "wk_wall", "wk_living1"]],
    ["pop-installer", 3, "POP and ceiling installer: designer ceilings and lighting", [3, 14], [15000, 35000],
      [["POP design and installation course", ["ITF Skills Centre"]], ["Trade Test Grade II, Plastering", ["Federal Ministry of Labour"]]],
      ["POP ceilings", "Gypsum boards", "Cornices", "Ceiling lights"], ["wk_ceiling1", "ceiling", "wk_living2"]],
  ];
  const CITIES = ["Lagos", "Abuja", "Port Harcourt", "Ibadan", "Enugu", "Kano"];
  const AREAS = { Lagos: ["Lekki", "Ikeja", "Ajah", "Yaba", "Ikorodu"], Abuja: ["Gwarinpa", "Lugbe", "Maitama", "Kubwa"], "Port Harcourt": ["GRA", "Rumuola", "Eliozu"], Ibadan: ["Bodija", "Akobo", "Oluyole"], Enugu: ["Independence Layout", "Trans-Ekulu"], Kano: ["Nassarawa GRA", "Tarauni"] };
  const WORK_TITLES = {
    architect: ["4-bedroom duplex design", "Terrace estate layout", "Bungalow approval drawings", "Mixed-use building design"],
    "structural-engineer": ["3-storey building structural design", "Raft foundation design", "Slab and column checks", "Integrity test report"],
    "quantity-surveyor": ["Duplex bill of quantities", "Estate cost plan"],
    builder: ["4-bedroom duplex, completed", "Block of 4 flats", "3-bedroom bungalow", "Office extension", "Fence and gatehouse"],
    electrician: ["Full house wiring", "Distribution board upgrade", "Solar and inverter install", "Office rewiring"],
    plumber: ["Master bathroom fitting", "Guest toilet renovation", "Pipework for new duplex", "Overhead tank installation"],
    tiler: ["Living room porcelain floor", "Marble floor finish", "Bathroom wall tiles", "Kitchen floor tiles"],
    mason: ["Blockwork for 5-bedroom duplex", "Fence wall", "Plaster and screed"],
    carpenter: ["Kitchen cabinets", "Panel doors and frames", "Roof framing", "Hip roof trusses"],
    welder: ["Main gate fabrication", "Steel staircase", "Warehouse steel frame"],
    painter: ["Interior repaint", "Exterior weatherguard", "Living room feature wall"],
    "pop-installer": ["Living room POP with lights", "Designer ceiling", "Dining area ceiling"],
  };
  const REVIEW_LINES = [
    "Finished on time and sent photos every day. I would hire again.",
    "Very neat work and honest about costs. No surprise bills.",
    "Good communication. A small delay because of rain but the quality is excellent.",
    "Came recommended and lived up to it. Careful with materials too.",
    "Explained everything in simple terms, which helped me a lot as I live abroad.",
    "Solid work. Fixed a problem from a previous contractor without fuss.",
    "Professional from start to finish. Cleaned up the site afterwards.",
    "Price was fair and the finish is beautiful. My family is happy.",
    "Responded quickly on WhatsApp and showed up when promised.",
    "Quality is good, though I had to remind them about the timeline once.",
  ];
  const proProfiles = [];
  const portfolioItems = [];
  const reviews = [];
  const proIdsByTrade = {};
  let nameIdx = 0;
  for (const [trade, count, headline, yrs, rate, quals, services, photos] of TRADE_PLAN) {
    proIdsByTrade[trade] = [];
    for (let k = 0; k < count; k++) {
      const name = PRO_NAMES[nameIdx];
      const city = CITIES[(nameIdx + k) % CITIES.length];
      const id = addUser(name, "pro", city, `pro${nameIdx + 1}`);
      nameIdx++;
      proIdsByTrade[trade].push(id);
      const years = between(yrs[0], yrs[1]);
      const qualifications = quals.map(([title, issuers], qi) => ({
        title,
        issuer: pick(issuers),
        year: 2026 - years + qi * 2 - (qi === 0 ? 1 : 0),
      }));
      const area = pick(AREAS[city]);
      proProfiles.push({
        user_id: id,
        trade,
        headline: `${headline} in ${city}`,
        bio: `${name.split(" ")[0]} has ${years} years of experience and works mainly around ${area} and nearby areas of ${city}. Known for clear quotes, steady progress updates and tidy sites.`,
        city,
        years_experience: years,
        day_rate_naira: Math.round(between(rate[0], rate[1]) / 1000) * 1000,
        whatsapp: null,
        avatar_url: null,
        qualifications,
        services: services.slice(0, 3 + (k % 2)),
      });
      verify(id, "id", "ID verified (NIN)");
      if (["architect", "structural-engineer", "quantity-surveyor", "builder"].includes(trade)) {
        if (k !== count - 1) verify(id, "professional_body", qualifications[1].title.replace(/^Registered /, "").replace(/^\w/, (c) => c.toUpperCase()));
      } else if (k % 2 === 0) {
        verify(id, "skills_test", "Passed Buildpadi skills test");
      }
      // Past work for most pros (sample photos)
      if ((nameIdx + k) % 5 !== 0) {
        const n = 2 + (k % 2);
        for (let w = 0; w < n; w++) {
          const titles = WORK_TITLES[trade];
          portfolioItems.push({
            id: randomUUID(),
            pro_id: id,
            title: `${titles[(k + w) % titles.length]}, ${pick(AREAS[city])}`,
            description: `Sample project photo showing the kind of ${services[w % services.length].toLowerCase()} work ${name.split(" ")[0]} does.`,
            image_url: img(photos[(k + w) % photos.length]),
            created_at: daysAgo(between(20, 700)),
          });
        }
      }
      // Reviews for most pros
      if ((nameIdx + k) % 6 !== 0) {
        const n = 1 + ((nameIdx * 3 + k) % 4);
        for (let r = 0; r < n; r++) {
          reviews.push({
            id: randomUUID(),
            reviewer_id: clients[(nameIdx + r * 5) % clients.length],
            subject_id: id,
            order_id: null,
            project_id: null,
            rating: r % 4 === 3 ? 4 : pick([5, 5, 5, 4]),
            comment: REVIEW_LINES[(nameIdx + r * 3) % REVIEW_LINES.length],
            created_at: daysAgo(between(3, 300)),
          });
        }
      }
    }
  }
  // A few supplier reviews
  suppliers.forEach((sid, i) => {
    for (let r = 0; r < 1 + (i % 3); r++) {
      reviews.push({
        id: randomUUID(), reviewer_id: clients[(i + r * 4) % clients.length], subject_id: sid, order_id: null, project_id: null,
        rating: pick([5, 4, 5]), comment: pick(["Delivered the exact quantity on the day promised.", "Good prices and the driver called before arriving.", "Materials were good quality. Will order again."]),
        created_at: daysAgo(between(3, 200)),
      });
    }
  });

  /* ---------- House plans: 25 ---------- */
  const architects = proIdsByTrade.architect;
  // [title, bedrooms, bathrooms, floors, m², plot, style, price, photo]
  const PLANS = [
    ["Compact 2-bedroom bungalow", 2, 2, 1, 85, "Fits half a plot (50×50 ft)", "Modern", 150000, "hp17"],
    ["Classic 3-bedroom bungalow", 3, 3, 1, 140, "Fits a 50×100 ft plot", "Classic", 200000, "ng_house5"],
    ["3-bedroom bungalow with BQ", 3, 4, 1, 165, "Fits a 50×100 ft plot", "Modern", 250000, "hp16"],
    ["4-bedroom family bungalow", 4, 4, 1, 190, "Fits a 60×120 ft plot", "Classic", 280000, "hp11"],
    ["Courtyard 4-bedroom bungalow", 4, 5, 1, 230, "Fits a 70×120 ft plot", "Contemporary", 320000, "hp20"],
    ["Starter 3-bedroom duplex", 3, 4, 2, 180, "Fits half a plot (50×60 ft)", "Modern", 300000, "hp9"],
    ["4-bedroom duplex with balcony", 4, 5, 2, 260, "Fits a 50×100 ft plot", "Modern", 350000, "hp1"],
    ["4-bedroom semi-detached duplex", 4, 5, 2, 240, "Two units on a 50×100 ft plot", "Contemporary", 380000, "hp18"],
    ["5-bedroom duplex with BQ", 5, 6, 2, 340, "Fits a 60×120 ft plot", "Contemporary", 450000, "hp3"],
    ["5-bedroom detached duplex with pool", 5, 6, 2, 420, "Fits a 100×100 ft plot", "Luxury", 600000, "hp4"],
    ["Modern 5-bedroom villa", 5, 7, 2, 480, "Fits a 100×120 ft plot", "Luxury", 750000, "hp5"],
    ["Tropical 4-bedroom duplex", 4, 5, 2, 280, "Fits a 60×100 ft plot", "Tropical", 380000, "hp15"],
    ["Palm-court 3-bedroom terrace", 3, 4, 2, 170, "Row of 4 on a 100×100 ft plot", "Modern", 280000, "hp14"],
    ["Beige 4-bedroom duplex", 4, 5, 2, 250, "Fits a 50×100 ft plot", "Classic", 330000, "hp13"],
    ["Block of 4 flats (2-bedroom)", 8, 8, 2, 360, "Fits a 50×100 ft plot", "Apartment", 500000, "hp19"],
    ["Block of 6 flats (3-bedroom)", 18, 18, 3, 720, "Fits a 100×100 ft plot", "Apartment", 850000, "hp19"],
    ["Brick 3-bedroom bungalow", 3, 3, 1, 150, "Fits a 50×100 ft plot", "Classic", 220000, "hp12"],
    ["Garage-front 4-bedroom duplex", 4, 4, 2, 230, "Fits a 50×100 ft plot", "Modern", 320000, "hp8"],
    ["Flat-roof 4-bedroom duplex", 4, 5, 2, 270, "Fits a 60×100 ft plot", "Contemporary", 400000, "hp22"],
    ["Glass-front 5-bedroom house", 5, 6, 2, 390, "Fits a 80×120 ft plot", "Luxury", 650000, "hp24"],
    ["Poolside 4-bedroom villa", 4, 5, 1, 300, "Fits a 80×120 ft plot", "Luxury", 550000, "hp2"],
    ["Split-level 4-bedroom home", 4, 5, 2, 290, "Fits a sloping 60×120 ft plot", "Contemporary", 420000, "hp7"],
    ["Charming 3-bedroom duplex", 3, 3, 2, 175, "Fits half a plot (50×60 ft)", "Classic", 260000, "hp10"],
    ["Corner-plot 5-bedroom duplex", 5, 6, 2, 360, "Fits a corner 70×120 ft plot", "Modern", 480000, "hp23"],
    ["Mini 1-bedroom starter home", 1, 1, 1, 55, "Fits a 30×50 ft plot", "Modern", 100000, "hp21"],
  ];
  const housePlans = PLANS.map(([title, bedrooms, bathrooms, floors, area, plot, style, price, photo], i) => ({
    id: randomUUID(),
    architect_id: architects[i % architects.length],
    title,
    bedrooms,
    bathrooms,
    floors,
    floor_area_m2: area,
    plot_size: plot,
    style,
    description: `${title}: ${bedrooms} bedroom${bedrooms > 1 ? "s" : ""}, ${bathrooms} bathroom${bathrooms > 1 ? "s" : ""} on ${floors === 1 ? "one floor" : `${floors} floors`}, about ${area} m². ${plot}. Sample listing: the drawing set includes floor plans, elevations and sections.`,
    price_naira: price,
    image_url: img(photo),
    plan_file_url: "https://example.com/sample-plan.pdf",
    active: true,
    created_at: daysAgo(between(1, 200)),
  }));

  /* ---------- Courses ---------- */
  const course = (title, trade, provider, city, mode, weeks, fee, startIn, badge, description) => ({
    id: randomUUID(), title, trade, provider, city, mode, description, duration_weeks: weeks, fee_naira: fee,
    starts_on: isoDate(daysAgo(-startIn)), capacity: 25, badge_label: badge, active: true, created_at: daysAgo(10),
  });
  const courses = [
    course("Modern tiling and marble finishing", "tiler", "ITF Skills Centre (sample)", "Lagos", "In person", 4, 45000, 21, "Certified tiler", "Hands-on course in large-format porcelain, marble and levelling systems."),
    course("Solar PV installation basics", "electrician", "Solar training partner (sample)", "Abuja", "Blended", 6, 85000, 30, "Solar installer", "Sizing, mounting and wiring small solar and inverter systems safely."),
    course("Plumbing for modern bathrooms", "plumber", "Trade school partner (sample)", "Port Harcourt", "In person", 4, 40000, 14, "Bathroom specialist", "PPR pipework, concealed cisterns and pressure testing."),
    course("POP and gypsum ceiling design", "pop-installer", "ITF Skills Centre (sample)", "Ibadan", "In person", 3, 35000, 28, "Ceiling designer", "Designer ceilings, cornices and lighting layouts."),
    course("Site safety for builders", "builder", "Safety training partner (sample)", "Lagos", "Online", 2, 20000, 7, "Safety trained", "Scaffolding, PPE and safe excavation for small sites."),
    course("Reading drawings for artisans", "mason", "Trade school partner (sample)", "Enugu", "Blended", 3, 25000, 18, "Drawing reader", "Understand plans, levels and setting out."),
  ];

  /* ---------- Group deals, leftovers, jobs ---------- */
  const byName = (n) => products.find((p) => p.name === n);
  const groupBuys = [
    ["Dangote 3X cement 42.5R (50kg)", 9800, 600, 12],
    ["Iron rod 12mm (12m length)", 9200, 400, 18],
    ["60×60 porcelain floor tile", 13200, 300, 10],
  ].map(([n, deal, target, days]) => {
    const p = byName(n);
    return { id: randomUUID(), product_id: p.id, supplier_id: p.supplier_id, deal_price_naira: deal, target_quantity: target, closes_on: isoDate(daysAgo(-days)), status: "open", created_at: daysAgo(3) };
  });
  const leftovers = [
    ["45 bags of cement, unopened", "cement-concrete", 45, "bag", 405000, "Lagos", "Lekki Phase 1", "Stored indoors on pallets", "Made 6 weeks ago", "cement_stack", 0],
    ["300 pieces 9-inch blocks", "blocks-bricks", 300, "piece", 180000, "Abuja", "Lugbe", "Good, a few chipped corners", null, "block_wall", 1],
    ["Leftover 60×60 tiles (14 m²)", "tiles-finishes", 14, "m²", 150000, "Port Harcourt", "GRA Phase 2", "Unused, in boxes", "Batch A-221", "floor_tiles", 2],
    ["12mm iron rods, 25 lengths", "steel", 25, "length", 200000, "Ibadan", "Bodija", "Slight surface rust", null, "rebar_bundle", 3],
    ["Emulsion paint, 6 buckets (white)", "paint", 6, "bucket", 210000, "Kano", "Nassarawa GRA", "Sealed", "Expires next year", "paint_lot", 4],
  ].map(([title, category, quantity, unit, price, city, area, condition, batch, photo, ci]) => ({
    id: randomUUID(), seller_id: clients[ci], project_id: null, title, category, quantity, unit, price_naira: price, city, pickup_area: area,
    condition, batch_info: batch, image_url: img(photo), status: "available", created_at: daysAgo(between(1, 20)),
  }));
  const jobs = [
    ["Build a 4-bedroom duplex in Lekki", "builder", "Lagos", "Lekki, Lagos", 45000000, 60000000, 2],
    ["Rewire a 3-bedroom flat", "electrician", "Abuja", "Gwarinpa, Abuja", 900000, 1500000, 5],
    ["Tile living room and kitchen (90 m²)", "tiler", "Port Harcourt", "Rumuola, Port Harcourt", 450000, 700000, 4],
    ["Design a 5-bedroom house for approval", "architect", "Enugu", "Independence Layout, Enugu", 1200000, 2500000, 10],
    ["Fence and gate for a 100×100 plot", "mason", "Ibadan", "Akobo, Ibadan", 2500000, 4000000, 1],
  ].map(([title, trade, city, location, min, max, ci], i) => ({
    id: randomUUID(), client_id: clients[ci], title, trade, city, location,
    description: `${title}. Sample job: drawings and site visit available on request. Please include your timeline and payment stages in your bid.`,
    budget_min_naira: min, budget_max_naira: max, drawings_url: null, closes_on: isoDate(daysAgo(-(10 + i * 3))), status: "open",
    awarded_bid_id: null, project_id: null, created_at: daysAgo(between(1, 6)),
  }));
  const bids = [];
  jobs.forEach((j) => {
    const pros = proIdsByTrade[j.trade] ?? [];
    pros.slice(0, 2).forEach((proId, k) => {
      bids.push({
        id: randomUUID(), job_id: j.id, pro_id: proId,
        amount_naira: Math.round((j.budget_min_naira + (j.budget_max_naira - j.budget_min_naira) * (0.3 + k * 0.4)) / 1000) * 1000,
        duration_weeks: 2 + k * 3, message: "Sample bid: I can start within two weeks and will share daily photo updates.", status: "submitted", created_at: daysAgo(1),
      });
    });
  });

  const fxRates = [
    { currency: "USD", naira_per_unit: 1550, updated_at: new Date() },
    { currency: "GBP", naira_per_unit: 1950, updated_at: new Date() },
    { currency: "EUR", naira_per_unit: 1680, updated_at: new Date() },
    { currency: "CAD", naira_per_unit: 1120, updated_at: new Date() },
  ];

  return [
    { table: "users", rows: users },
    { table: "verifications", rows: verifications },
    { table: "supplier_profiles", rows: supplierProfiles },
    { table: "pro_profiles", rows: proProfiles },
    { table: "portfolio_items", rows: portfolioItems },
    { table: "products", rows: products },
    { table: "price_points", rows: pricePoints },
    { table: "equipment", rows: equipment },
    { table: "reviews", rows: reviews },
    { table: "house_plans", rows: housePlans },
    { table: "courses", rows: courses },
    { table: "group_buys", rows: groupBuys },
    { table: "leftovers", rows: leftovers },
    { table: "jobs", rows: jobs },
    { table: "bids", rows: bids },
    { table: "fx_rates", rows: fxRates },
  ];
}
