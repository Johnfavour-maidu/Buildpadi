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
