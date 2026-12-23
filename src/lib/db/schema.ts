import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  timestamp,
  date,
  boolean,
  doublePrecision,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";

/* ---------- Enums ---------- */

export const roleEnum = pgEnum("role", ["client", "pro", "supplier", "admin"]);

export const verificationTypeEnum = pgEnum("verification_type", [
  "id", // NIN or other government ID
  "business", // CAC registration
  "professional_body", // COREN, ARCON, NIOB, etc.
  "site_visit", // Buildpadi visited the business or yard
  "skills_test", // passed a practical trade test
]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "pending",
  "verified",
  "rejected",
]);

export const orderStatusEnum = pgEnum("order_status", [
  "awaiting_payment",
  "in_escrow",
  "delivered",
  "released",
  "disputed",
  "cancelled",
]);

export const projectStatusEnum = pgEnum("project_status", [
  "planning",
  "active",
  "completed",
  "paused",
]);

export const milestoneStatusEnum = pgEnum("milestone_status", [
  "not_started",
  "funded", // client has paid this stage into escrow
  "in_progress",
  "submitted", // builder says the stage is done
  "approved", // client approved, money released
]);

export const ledgerTypeEnum = pgEnum("ledger_type", ["hold", "release", "refund"]);

/* ---------- People ---------- */

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("client"),
  city: text("city"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Each check Buildpadi has done on a user. Shown as badges on their profile. */
export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: verificationTypeEnum("type").notNull(),
    label: text("label").notNull(), // e.g. "COREN registered", "NIN verified"
    status: verificationStatusEnum("status").notNull().default("pending"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
  },
  (t) => [index("verifications_user_idx").on(t.userId)],
);

export const proProfiles = pgTable("pro_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  trade: text("trade").notNull(), // slug from TRADES
  headline: text("headline").notNull(),
  bio: text("bio"),
  city: text("city").notNull(),
  yearsExperience: integer("years_experience").notNull().default(0),
  dayRateNaira: integer("day_rate_naira"),
  whatsapp: text("whatsapp"),
  avatarUrl: text("avatar_url"),
});

export const portfolioItems = pgTable("portfolio_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  proId: uuid("pro_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const supplierProfiles = pgTable("supplier_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  businessName: text("business_name").notNull(),
  city: text("city").notNull(),
  address: text("address"),
  whatsapp: text("whatsapp"),
  description: text("description"),
});

/* ---------- Materials marketplace ---------- */

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: text("category").notNull(), // slug from MATERIAL_CATEGORIES
    name: text("name").notNull(),
    unit: text("unit").notNull(), // "bag", "piece", "ton", "m²"
    priceNaira: integer("price_naira").notNull(),
    stock: integer("stock").notNull().default(0),
    description: text("description"),
    imageUrl: text("image_url"),
    active: boolean("active").notNull().default(true),
    /** Passed a lab test arranged through Buildpadi. */
    tested: boolean("tested").notNull().default(false),
    testedNote: text("tested_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_category_idx").on(t.category)],
);

/* ---------- Price tracker ---------- */

export const pricePoints = pgTable(
  "price_points",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    material: text("material").notNull(), // key from TRACKED_MATERIALS
    city: text("city").notNull(),
    priceNaira: integer("price_naira").notNull(),
    recordedOn: date("recorded_on").notNull(),
    source: text("source"), // "supplier listings", "field survey"
  },
  (t) => [index("price_points_lookup_idx").on(t.material, t.city, t.recordedOn)],
);

/* ---------- Orders and escrow ---------- */

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  buyerId: uuid("buyer_id")
    .notNull()
    .references(() => users.id),
  supplierId: uuid("supplier_id")
    .notNull()
    .references(() => users.id),
  status: orderStatusEnum("status").notNull().default("awaiting_payment"),
  totalNaira: integer("total_naira").notNull(),
  deliveryAddress: text("delivery_address").notNull(),
  disputeReason: text("dispute_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  leftoverId: uuid("leftover_id"),
  name: text("name").notNull(), // snapshot at order time
  unit: text("unit").notNull(),
  quantity: integer("quantity").notNull(),
  unitPriceNaira: integer("unit_price_naira").notNull(),
});

/* ---------- Projects ---------- */

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id),
  proId: uuid("pro_id").references(() => users.id),
  title: text("title").notNull(),
  location: text("location").notNull(),
  description: text("description"),
  budgetNaira: integer("budget_naira").notNull(),
  status: projectStatusEnum("status").notNull().default("planning"),
  /** Build-from-abroad: show amounts in the owner's currency and offer inspections. */
  fromAbroad: boolean("from_abroad").notNull().default(false),
  homeCurrency: text("home_currency"), // USD, GBP, EUR, CAD
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const milestones = pgTable("milestones", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  position: integer("position").notNull(),
  amountNaira: integer("amount_naira").notNull(),
  status: milestoneStatusEnum("status").notNull().default("not_started"),
  dueDate: date("due_date"),
});

/** Site photos and notes. Time and location are recorded automatically. */
export const projectUpdates = pgTable("project_updates", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  milestoneId: uuid("milestone_id").references(() => milestones.id, { onDelete: "set null" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => users.id),
  note: text("note").notNull(),
  photoUrl: text("photo_url"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Every movement of money held by Buildpadi. */
export const escrowLedger = pgTable("escrow_ledger", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").references(() => orders.id),
  milestoneId: uuid("milestone_id").references(() => milestones.id),
  rentalId: uuid("rental_id"),
  serviceRequestId: uuid("service_request_id"),
  type: ledgerTypeEnum("type").notNull(),
  amountNaira: integer("amount_naira").notNull(),
  reference: text("reference"), // payment provider reference
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Ratings and reviews ---------- */

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewerId: uuid("reviewer_id")
      .notNull()
      .references(() => users.id),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => users.id),
    orderId: uuid("order_id").references(() => orders.id),
    projectId: uuid("project_id").references(() => projects.id),
    rating: integer("rating").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reviews_subject_idx").on(t.subjectId)],
);

export const savedPros = pgTable(
  "saved_pros",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    proId: uuid("pro_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.proId] })],
);

/* =====================================================================
   PHASE 2
   ===================================================================== */

/* ---------- Contractor bidding ---------- */

export const jobStatusEnum = pgEnum("job_status", ["open", "awarded", "closed"]);
export const bidStatusEnum = pgEnum("bid_status", ["submitted", "accepted", "declined", "withdrawn"]);

/** A project a client posts so contractors and pros can bid on it. */
export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => users.id),
    title: text("title").notNull(),
    description: text("description").notNull(),
    trade: text("trade").notNull(), // slug from TRADES
    city: text("city").notNull(),
    location: text("location").notNull(),
    budgetMinNaira: integer("budget_min_naira"),
    budgetMaxNaira: integer("budget_max_naira"),
    drawingsUrl: text("drawings_url"),
    closesOn: date("closes_on").notNull(),
    status: jobStatusEnum("status").notNull().default("open"),
    awardedBidId: uuid("awarded_bid_id"),
    projectId: uuid("project_id").references(() => projects.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("jobs_status_idx").on(t.status, t.city)],
);

export const bids = pgTable(
  "bids",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    proId: uuid("pro_id")
      .notNull()
      .references(() => users.id),
    amountNaira: integer("amount_naira").notNull(),
    durationWeeks: integer("duration_weeks").notNull(),
    message: text("message").notNull(),
    status: bidStatusEnum("status").notNull().default("submitted"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("bids_job_idx").on(t.jobId)],
);

/* ---------- Equipment rental ---------- */

export const rentalStatusEnum = pgEnum("rental_status", [
  "requested", // renter asked for dates
  "confirmed", // owner accepted
  "paid", // rent + deposit held safely
  "on_hire", // owner handed over (photos taken)
  "returned", // renter brought it back (photos taken)
  "completed", // owner confirmed condition: rent released, deposit refunded
  "disputed", // owner reported damage or renter raised a problem
  "declined",
  "cancelled",
]);

export const equipment = pgTable(
  "equipment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: text("category").notNull(), // slug from EQUIPMENT_CATEGORIES
    city: text("city").notNull(),
    dailyRateNaira: integer("daily_rate_naira").notNull(),
    weeklyRateNaira: integer("weekly_rate_naira"),
    depositNaira: integer("deposit_naira").notNull().default(0),
    operatorAvailable: boolean("operator_available").notNull().default(false),
    operatorDailyNaira: integer("operator_daily_naira"),
    description: text("description"),
    imageUrl: text("image_url"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("equipment_category_idx").on(t.category, t.city)],
);

export const rentals = pgTable("rentals", {
  id: uuid("id").primaryKey().defaultRandom(),
  equipmentId: uuid("equipment_id")
    .notNull()
    .references(() => equipment.id),
  renterId: uuid("renter_id")
    .notNull()
    .references(() => users.id),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  days: integer("days").notNull(),
  withOperator: boolean("with_operator").notNull().default(false),
  rentNaira: integer("rent_naira").notNull(),
  depositNaira: integer("deposit_naira").notNull(),
  siteAddress: text("site_address").notNull(),
  status: rentalStatusEnum("status").notNull().default("requested"),
  handoverPhotoUrl: text("handover_photo_url"),
  handoverNote: text("handover_note"),
  returnPhotoUrl: text("return_photo_url"),
  returnNote: text("return_note"),
  disputeReason: text("dispute_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Services handled by the Buildpadi team or partners ---------- */

export const serviceTypeEnum = pgEnum("service_type", [
  "land_check", // land title and building approval checks
  "quality_test", // lab test of blocks, rods, concrete
  "cleanup", // post-construction cleaning and waste removal
  "truck", // truck or tipper booking
  "site_inspection", // independent inspector visit (build-from-abroad)
]);

export const serviceStatusEnum = pgEnum("service_status", [
  "submitted",
  "quoted", // team has priced it
  "paid", // customer paid into safe hold
  "scheduled",
  "completed", // report delivered, payment released to partner
  "cancelled",
]);

export const serviceRequests = pgTable(
  "service_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    type: serviceTypeEnum("type").notNull(),
    projectId: uuid("project_id").references(() => projects.id),
    productId: uuid("product_id").references(() => products.id),
    city: text("city").notNull(),
    location: text("location").notNull(),
    preferredDate: date("preferred_date"),
    details: text("details").notNull(),
    /** Type-specific answers, e.g. truck type or plot size, as JSON text. */
    extra: text("extra"),
    status: serviceStatusEnum("status").notNull().default("submitted"),
    quoteNaira: integer("quote_naira"),
    quoteNote: text("quote_note"),
    scheduledFor: date("scheduled_for"),
    reportNote: text("report_note"),
    reportUrl: text("report_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("service_requests_status_idx").on(t.status)],
);

/* ---------- Group buying ---------- */

export const groupBuyStatusEnum = pgEnum("group_buy_status", ["open", "succeeded", "failed", "cancelled"]);

export const groupBuys = pgTable("group_buys", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id),
  supplierId: uuid("supplier_id")
    .notNull()
    .references(() => users.id),
  dealPriceNaira: integer("deal_price_naira").notNull(),
  targetQuantity: integer("target_quantity").notNull(),
  closesOn: date("closes_on").notNull(),
  status: groupBuyStatusEnum("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const groupBuyPledges = pgTable(
  "group_buy_pledges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupBuyId: uuid("group_buy_id")
      .notNull()
      .references(() => groupBuys.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    quantity: integer("quantity").notNull(),
    deliveryAddress: text("delivery_address").notNull(),
    orderId: uuid("order_id").references(() => orders.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("pledges_group_idx").on(t.groupBuyId)],
);

/* ---------- Leftover materials ---------- */

export const leftoverStatusEnum = pgEnum("leftover_status", ["available", "reserved", "sold", "withdrawn"]);

export const leftovers = pgTable(
  "leftovers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => users.id),
    projectId: uuid("project_id").references(() => projects.id),
    title: text("title").notNull(),
    category: text("category").notNull(),
    quantity: integer("quantity").notNull(),
    unit: text("unit").notNull(),
    priceNaira: integer("price_naira").notNull(), // price for the whole lot
    city: text("city").notNull(),
    pickupArea: text("pickup_area").notNull(),
    condition: text("condition"),
    batchInfo: text("batch_info"), // manufacture date or batch number
    imageUrl: text("image_url"),
    status: leftoverStatusEnum("status").notNull().default("available"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("leftovers_status_idx").on(t.status, t.city)],
);

/* ---------- Exchange rates for build-from-abroad ---------- */

export const fxRates = pgTable("fx_rates", {
  currency: text("currency").primaryKey(), // USD, GBP, EUR, CAD
  nairaPerUnit: integer("naira_per_unit").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
