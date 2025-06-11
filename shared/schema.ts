import { pgTable, text, serial, integer, boolean, timestamp, varchar, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// 寺院テーブル
export const temples = pgTable("temples", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sect: text("sect").notNull(), // 宗派
  postalCode: varchar("postal_code", { length: 8 }).notNull(),
  prefecture: text("prefecture").notNull(), // 都道府県
  city: text("city").notNull(), // 市区町村
  phoneNumber: text("phone_number").notNull(),
  mobileNumber: text("mobile_number").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  lastName: text("last_name").notNull(), // 苗字
  lastNameKana: text("last_name_kana").notNull(), // 苗字かな
  firstName: text("first_name").notNull(), // 名前
  firstNameKana: text("first_name_kana").notNull(), // 名前かな
  age: integer("age").notNull(),
  gender: text("gender").notNull(), // "male" or "female"
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  inviteToken: text("invite_token"),
  inviteExpires: timestamp("invite_expires"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 中間テーブル：ユーザーと寺院のN:N関係
export const templeUsers = pgTable("temple_users", {
  id: serial("id").primaryKey(),
  templeId: integer("temple_id").references(() => temples.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  role: text("role").notNull().default("staff"), // "admin" or "staff"
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  // ユニーク制約：同じユーザーが同じ寺院に重複して登録されないように
  uniqueTempleUser: unique().on(table.templeId, table.userId),
}));

export const parishioners = pgTable("parishioners", {
  id: serial("id").primaryKey(),
  templeId: integer("temple_id").references(() => temples.id).notNull(),
  familyName: varchar("family_name").notNull(),
  familyNameKana: varchar("family_name_kana").notNull(),
  firstName: varchar("first_name").notNull(),
  firstNameKana: varchar("first_name_kana").notNull(),
  email: varchar("email"),
  phone: varchar("phone"),
  cellPhone: varchar("cell_phone"),
  notes: text("notes"),
  relationshipType: varchar("relationship_type").notNull(),
  password: varchar("password"), // For parishioner login
  isActive: boolean("is_active").default(true).notNull(), // Account status
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const parishionerAddresses = pgTable("parishioner_addresses", {
  id: serial("id").primaryKey(),
  parishionerId: integer("parishioner_id").references(() => parishioners.id, { onDelete: "cascade" }).notNull(),
  postalCode: varchar("postal_code"),
  prefecture: varchar("prefecture"),
  city: varchar("city"),
  address: varchar("address"),
  isPrimary: boolean("is_primary").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const visits = pgTable("visits", {
  id: serial("id").primaryKey(),
  parishionerId: integer("parishioner_id").references(() => parishioners.id, { onDelete: "cascade" }).notNull(),
  staffId: integer("staff_id").references(() => users.id).notNull(),
  visitedAt: timestamp("visited_at").notNull(),
  visitType: text("visit_type").notNull(),
  remarks: text("remarks"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const memorialRecords = pgTable("memorial_records", {
  id: serial("id").primaryKey(),
  parishionerId: integer("parishioner_id").references(() => parishioners.id, { onDelete: "cascade" }).notNull(),
  posthumousName: text("posthumous_name").notNull(),
  secularName: text("secular_name").notNull(),
  deathDate: timestamp("death_date").notNull(),
  relationship: varchar("relationship"),
  remarks: text("remarks"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  location: text("location"),
  eventType: text("event_type").notNull(), // 'ceremony', 'meeting', 'memorial', 'maintenance', 'other'
  parishionerId: integer("parishioner_id").references(() => parishioners.id, { onDelete: "cascade" }),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  isAllDay: boolean("is_all_day").default(false).notNull(),
  recurrence: text("recurrence"), // 'daily', 'weekly', 'monthly', 'yearly', null
  color: text("color").default("#3b82f6"), // hex color for calendar display
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Relations
export const templesRelations = relations(temples, ({ many }) => ({
  templeUsers: many(templeUsers),
  parishioners: many(parishioners),
}));

export const usersRelations = relations(users, ({ many }) => ({
  templeUsers: many(templeUsers),
}));

export const templeUsersRelations = relations(templeUsers, ({ one }) => ({
  temple: one(temples, {
    fields: [templeUsers.templeId],
    references: [temples.id],
  }),
  user: one(users, {
    fields: [templeUsers.userId],
    references: [users.id],
  }),
}));

export const parishionersRelations = relations(parishioners, ({ one, many }) => ({
  temple: one(temples, {
    fields: [parishioners.templeId],
    references: [temples.id],
  }),
  addresses: many(parishionerAddresses),
  visits: many(visits),
  memorialRecords: many(memorialRecords),
}));

export const parishionerAddressesRelations = relations(parishionerAddresses, ({ one }) => ({
  parishioner: one(parishioners, {
    fields: [parishionerAddresses.parishionerId],
    references: [parishioners.id],
  }),
}));

// Insert schemas
export const insertTempleSchema = createInsertSchema(temples).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTempleUserSchema = createInsertSchema(templeUsers).omit({
  id: true,
  createdAt: true,
});

export const insertParishionerSchema = createInsertSchema(parishioners).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  templeId: true,
}).extend({
  familyName: z.string().min(1, "苗字は必須です"),
  familyNameKana: z.string().min(1, "苗字フリガナは必須です"),
  firstName: z.string().min(1, "名は必須です"),
  firstNameKana: z.string().min(1, "名フリガナは必須です"),
  email: z.string().email("正しいメールアドレスを入力してください").optional().or(z.literal("")),
  phone: z.string().optional(),
  cellPhone: z.string().optional(),
  notes: z.string().optional(),
  relationshipType: z.string().min(1, "関係種別は必須です"),
});

export const insertParishionerAddressSchema = createInsertSchema(parishionerAddresses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  parishionerId: true,
}).extend({
  postalCode: z.string().optional(),
  prefecture: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  isPrimary: z.boolean().default(false),
});

// Schema for creating parishioner with addresses
export const parishionerWithAddressesSchema = z.object({
  // Parishioner basic info
  familyName: z.string().min(1, "苗字は必須です"),
  familyNameKana: z.string().min(1, "苗字フリガナは必須です"),
  firstName: z.string().min(1, "名は必須です"),
  firstNameKana: z.string().min(1, "名フリガナは必須です"),
  email: z.string().email("正しいメールアドレスを入力してください").optional().or(z.literal("")),
  phone: z.string().optional(),
  cellPhone: z.string().optional(),
  notes: z.string().optional(),
  relationshipType: z.string().min(1, "関係種別は必須です"),
  // Addresses array
  addresses: z.array(z.object({
    postalCode: z.string().optional(),
    prefecture: z.string().optional(),
    city: z.string().optional(),
    address: z.string().optional(),
    isPrimary: z.boolean().default(false),
  })).min(1, "最低1つの住所が必要です"),
});

export const insertVisitSchema = createInsertSchema(visits).omit({
  id: true,
  createdAt: true,
}).extend({
  visitedAt: z.union([
    z.string().transform((str) => new Date(str)),
    z.date()
  ], { 
    errorMap: () => ({ message: "お参り日時を正しく入力してください" })
  }),
  parishionerId: z.number({ errorMap: () => ({ message: "檀家を選択してください" }) }),
  staffId: z.number({ errorMap: () => ({ message: "担当者を選択してください" }) }),
  visitType: z.string().min(1, "お参り種別を選択してください"),
  remarks: z.string().optional(),
});

export const insertMemorialRecordSchema = createInsertSchema(memorialRecords).omit({
  id: true,
  createdAt: true,
}).extend({
  parishionerId: z.number({ errorMap: () => ({ message: "施主を選択してください" }) }),
  posthumousName: z.string().min(1, "戒名は必須です"),
  secularName: z.string().min(1, "俗名は必須です"),
  deathDate: z.union([
    z.string().transform((str) => new Date(str)),
    z.date()
  ], { 
    errorMap: () => ({ message: "死亡年月日を正しく入力してください" })
  }),
  relationship: z.string().optional(),
  remarks: z.string().optional(),
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  title: z.string().min(1, "タイトルは必須です"),
  startTime: z.union([
    z.string().transform((str) => new Date(str)),
    z.date()
  ], { 
    errorMap: () => ({ message: "開始時間を正しく入力してください" })
  }),
  endTime: z.union([
    z.string().transform((str) => new Date(str)),
    z.date()
  ], { 
    errorMap: () => ({ message: "終了時間を正しく入力してください" })
  }),
  eventType: z.string().min(1, "イベント種別を選択してください"),
  createdBy: z.number({ errorMap: () => ({ message: "作成者情報が必要です" }) }),
  parishionerId: z.number().optional(),
  description: z.string().optional(),
  location: z.string().optional(),
  isRecurring: z.boolean().optional(),
  recurrencePattern: z.string().optional(),
  color: z.string().optional(),
});

// Registration schemas
export const templeRegistrationSchema = z.object({
  templeName: z.string().min(1, "寺院名は必須です"),
  sect: z.string().min(1, "宗派は必須です"),
  postalCode: z.string().regex(/^\d{3}-?\d{4}$/, "正しい郵便番号を入力してください"),
  prefecture: z.string().min(1, "都道府県は必須です"),
  city: z.string().min(1, "市区町村は必須です"),
  phoneNumber: z.string().min(1, "電話番号は必須です"),
  mobileNumber: z.string().min(1, "携帯電話番号は必須です"),
});

export const userRegistrationSchema = z.object({
  lastName: z.string().min(1, "苗字は必須です"),
  lastNameKana: z.string().min(1, "苗字かなは必須です"),
  firstName: z.string().min(1, "名前は必須です"),
  firstNameKana: z.string().min(1, "名前かなは必須です"),
  age: z.number().min(1, "年齢は必須です").max(150, "正しい年齢を入力してください"),
  gender: z.enum(["male", "female"], { required_error: "性別は必須です" }),
  email: z.string().email("正しいメールアドレスを入力してください"),
  password: z.string().min(6, "パスワードは6文字以上で入力してください"),
});

// Login schema
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Parishioner login schema
export const parishionerLoginSchema = z.object({
  email: z.string().email("正しいメールアドレスを入力してください"),
  password: z.string().min(1, "パスワードを入力してください"),
});

// Parishioner password setup schema
export const parishionerPasswordSetupSchema = z.object({
  email: z.string().email("正しいメールアドレスを入力してください"),
  password: z.string().min(6, "パスワードは6文字以上で入力してください"),
  confirmPassword: z.string().min(6, "確認パスワードを入力してください"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "パスワードが一致しません",
  path: ["confirmPassword"],
});

// Staff invitation schema
export const inviteStaffSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["admin", "staff"]),
});

// Types
export type Temple = typeof temples.$inferSelect;
export type InsertTemple = z.infer<typeof insertTempleSchema>;
export type User = typeof users.$inferSelect & { name?: string; role?: string };
export type InsertUser = z.infer<typeof insertUserSchema>;
export type TempleUser = typeof templeUsers.$inferSelect;
export type InsertTempleUser = z.infer<typeof insertTempleUserSchema>;
export type Parishioner = typeof parishioners.$inferSelect;
export type InsertParishioner = z.infer<typeof insertParishionerSchema>;
export type ParishionerAddress = typeof parishionerAddresses.$inferSelect;
export type InsertParishionerAddress = z.infer<typeof insertParishionerAddressSchema>;
export type Visit = typeof visits.$inferSelect;
export type InsertVisit = z.infer<typeof insertVisitSchema>;
export type MemorialRecord = typeof memorialRecords.$inferSelect;
export type InsertMemorialRecord = z.infer<typeof insertMemorialRecordSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type ParishionerLoginRequest = z.infer<typeof parishionerLoginSchema>;
export type ParishionerPasswordSetup = z.infer<typeof parishionerPasswordSetupSchema>;
export type InviteStaffRequest = z.infer<typeof inviteStaffSchema>;
export type TempleRegistration = z.infer<typeof templeRegistrationSchema>;
export type UserRegistration = z.infer<typeof userRegistrationSchema>;

// Extended types with relations
export type VisitWithRelations = Visit & {
  parishioner: Parishioner;
  staff: User;
};

export type ParishionerWithAddresses = Parishioner & {
  addresses: ParishionerAddress[];
};

export type MemorialRecordWithParishioner = MemorialRecord & {
  parishioner: Parishioner;
};

export type EventWithRelations = Event & {
  parishioner?: Parishioner;
  createdByUser: User;
};
