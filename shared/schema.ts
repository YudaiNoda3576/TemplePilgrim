import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("staff"), // "admin" or "staff"
  isActive: boolean("is_active").notNull().default(true),
  inviteToken: text("invite_token"),
  inviteExpires: timestamp("invite_expires"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const parishioners = pgTable("parishioners", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  phoneNumber: text("phone_number"),
  region: text("region"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const visits = pgTable("visits", {
  id: serial("id").primaryKey(),
  parishionerId: integer("parishioner_id").notNull(),
  staffId: integer("staff_id").notNull(),
  visitedAt: timestamp("visited_at").notNull(),
  visitType: text("visit_type").notNull(),
  remarks: text("remarks"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const memorialRecords = pgTable("memorial_records", {
  id: serial("id").primaryKey(),
  parishionerId: integer("parishioner_id").notNull(),
  posthumousName: text("posthumous_name").notNull(),
  secularName: text("secular_name").notNull(),
  deathDate: timestamp("death_date").notNull(),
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
  parishionerId: integer("parishioner_id").references(() => parishioners.id),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  isAllDay: boolean("is_all_day").default(false).notNull(),
  recurrence: text("recurrence"), // 'daily', 'weekly', 'monthly', 'yearly', null
  color: text("color").default("#3b82f6"), // hex color for calendar display
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertParishionerSchema = createInsertSchema(parishioners).omit({
  id: true,
  createdAt: true,
});

export const insertVisitSchema = createInsertSchema(visits).omit({
  id: true,
  createdAt: true,
});

export const insertMemorialRecordSchema = createInsertSchema(memorialRecords).omit({
  id: true,
  createdAt: true,
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Login schema
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Staff invitation schema
export const inviteStaffSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["admin", "staff"]),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Parishioner = typeof parishioners.$inferSelect;
export type InsertParishioner = z.infer<typeof insertParishionerSchema>;
export type Visit = typeof visits.$inferSelect;
export type InsertVisit = z.infer<typeof insertVisitSchema>;
export type MemorialRecord = typeof memorialRecords.$inferSelect;
export type InsertMemorialRecord = z.infer<typeof insertMemorialRecordSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type InviteStaffRequest = z.infer<typeof inviteStaffSchema>;

// Extended types with relations
export type VisitWithRelations = Visit & {
  parishioner: Parishioner;
  staff: User;
};

export type MemorialRecordWithParishioner = MemorialRecord & {
  parishioner: Parishioner;
};

export type EventWithRelations = Event & {
  parishioner?: Parishioner;
  createdByUser: User;
};
