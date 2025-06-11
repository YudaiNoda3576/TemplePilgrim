import bcrypt from "bcrypt";
import { 
  temples, users, templeUsers, parishioners, parishionerAddresses, visits, memorialRecords, events,
  type Temple, type InsertTemple,
  type User, type InsertUser, 
  type TempleUser, type InsertTempleUser,
  type Parishioner, type InsertParishioner, type ParishionerWithAddresses,
  type ParishionerAddress, type InsertParishionerAddress,
  type Visit, type InsertVisit, type VisitWithRelations,
  type MemorialRecord, type InsertMemorialRecord, type MemorialRecordWithParishioner,
  type Event, type InsertEvent, type EventWithRelations,
  type TempleRegistration, type UserRegistration
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Registration methods
  registerTempleAndUser(temple: TempleRegistration, user: UserRegistration): Promise<{ temple: Temple; user: User }>;
  
  // Temple methods
  getTemple(id: number): Promise<Temple | undefined>;
  createTemple(temple: InsertTemple): Promise<Temple>;
  
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number): Promise<boolean>;
  getAllStaff(): Promise<User[]>;
  
  // Parishioner methods
  getParishioner(id: number): Promise<ParishionerWithAddresses | undefined>;
  getParishionerByEmail(email: string): Promise<Parishioner | undefined>;
  getAllParishioners(): Promise<ParishionerWithAddresses[]>;
  createParishioner(parishioner: InsertParishioner, addresses: InsertParishionerAddress[]): Promise<ParishionerWithAddresses>;
  updateParishioner(id: number, updates: Partial<InsertParishioner>): Promise<Parishioner | undefined>;
  setupParishionerPassword(email: string, password: string): Promise<boolean>;
  updateParishionerLastLogin(id: number): Promise<void>;
  deleteParishioner(id: number): Promise<boolean>;
  searchParishioners(query: string): Promise<ParishionerWithAddresses[]>;
  
  // Address methods
  createParishionerAddress(address: InsertParishionerAddress): Promise<ParishionerAddress>;
  updateParishionerAddress(id: number, updates: Partial<InsertParishionerAddress>): Promise<ParishionerAddress | undefined>;
  deleteParishionerAddress(id: number): Promise<boolean>;
  getParishionerAddresses(parishionerId: number): Promise<ParishionerAddress[]>;
  
  // Visit methods
  getVisit(id: number): Promise<Visit | undefined>;
  getAllVisits(): Promise<VisitWithRelations[]>;
  getVisitsByParishioner(parishionerId: number): Promise<VisitWithRelations[]>;
  getVisitsByStaff(staffId: number): Promise<VisitWithRelations[]>;
  createVisit(visit: InsertVisit): Promise<Visit>;
  updateVisit(id: number, updates: Partial<InsertVisit>): Promise<Visit | undefined>;
  deleteVisit(id: number): Promise<boolean>;
  getRecentVisits(limit?: number): Promise<VisitWithRelations[]>;
  
  // Memorial record methods
  getMemorialRecord(id: number): Promise<MemorialRecord | undefined>;
  getAllMemorialRecords(): Promise<MemorialRecordWithParishioner[]>;
  getMemorialRecordsByParishioner(parishionerId: number): Promise<MemorialRecord[]>;
  createMemorialRecord(record: InsertMemorialRecord): Promise<MemorialRecord>;
  updateMemorialRecord(id: number, updates: Partial<InsertMemorialRecord>): Promise<MemorialRecord | undefined>;
  deleteMemorialRecord(id: number): Promise<boolean>;
  getUpcomingMemorialDates(): Promise<MemorialRecordWithParishioner[]>;
  
  // Event methods
  getEvent(id: number): Promise<Event | undefined>;
  getAllEvents(): Promise<EventWithRelations[]>;
  getEventsByDateRange(startDate: Date, endDate: Date): Promise<EventWithRelations[]>;
  getEventsByMonth(year: number, month: number): Promise<EventWithRelations[]>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, updates: Partial<InsertEvent>): Promise<Event | undefined>;
  deleteEvent(id: number): Promise<boolean>;
  getUpcomingEvents(limit?: number): Promise<EventWithRelations[]>;
}

export class DatabaseStorage implements IStorage {
  // Registration methods
  async registerTempleAndUser(templeData: TempleRegistration, userData: UserRegistration): Promise<{ temple: Temple; user: User }> {
    // Create temple first
    const [temple] = await db
      .insert(temples)
      .values({
        name: templeData.templeName,
        sect: templeData.sect,
        postalCode: templeData.postalCode,
        prefecture: templeData.prefecture,
        city: templeData.city,
        phoneNumber: templeData.phoneNumber,
        mobileNumber: templeData.mobileNumber,
      })
      .returning();

    // Hash password
    const hashedPassword = await bcrypt.hash(userData.password, 10);

    // Create admin user for the temple
    const [user] = await db
      .insert(users)
      .values({
        lastName: userData.lastName,
        lastNameKana: userData.lastNameKana,
        firstName: userData.firstName,
        firstNameKana: userData.firstNameKana,
        age: userData.age,
        gender: userData.gender,
        email: userData.email,
        password: hashedPassword,
      })
      .returning();

    // Create temple-user relationship
    await db
      .insert(templeUsers)
      .values({
        templeId: temple.id,
        userId: user.id,
        role: "admin",
      });

    return { 
      temple, 
      user: { ...user, name: `${user.lastName} ${user.firstName}`, role: "admin" }
    };
  }

  // Temple methods
  async getTemple(id: number): Promise<Temple | undefined> {
    const [temple] = await db.select().from(temples).where(eq(temples.id, id));
    return temple;
  }

  async createTemple(templeData: InsertTemple): Promise<Temple> {
    const [temple] = await db.insert(temples).values(templeData).returning();
    return temple;
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    if (!user) return undefined;
    
    // Get user's role from temple_users junction table
    const [templeUser] = await db.select().from(templeUsers).where(eq(templeUsers.userId, id));
    const role = templeUser?.role || "staff";
    
    return { ...user, name: `${user.lastName} ${user.firstName}`, role };
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user) return undefined;
    
    // Get user's role from temple_users junction table
    const [templeUser] = await db.select().from(templeUsers).where(eq(templeUsers.userId, user.id));
    const role = templeUser?.role || "staff";
    
    return { ...user, name: `${user.lastName} ${user.firstName}`, role };
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(userData).returning();
    return { ...user, name: `${user.lastName} ${user.firstName}` };
  }

  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  async deleteUser(id: number): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getAllStaff(): Promise<User[]> {
    const rawUsers = await db.select().from(users);
    return rawUsers.map(user => ({
      ...user,
      name: `${user.lastName} ${user.firstName}`
    }));
  }

  // Parishioner methods with address support
  async getParishioner(id: number): Promise<ParishionerWithAddresses | undefined> {
    const [parishioner] = await db.select().from(parishioners).where(eq(parishioners.id, id));
    if (!parishioner) return undefined;
    
    const addresses = await db.select().from(parishionerAddresses).where(eq(parishionerAddresses.parishionerId, id));
    
    return {
      ...parishioner,
      addresses: addresses
    };
  }

  async getAllParishioners(): Promise<ParishionerWithAddresses[]> {
    const allParishioners = await db.select().from(parishioners);
    
    const result: ParishionerWithAddresses[] = [];
    for (const parishioner of allParishioners) {
      const addresses = await db.select().from(parishionerAddresses).where(eq(parishionerAddresses.parishionerId, parishioner.id));
      result.push({
        ...parishioner,
        addresses: addresses
      });
    }
    
    return result;
  }

  async createParishioner(parishionerData: InsertParishioner, addresses: InsertParishionerAddress[]): Promise<ParishionerWithAddresses> {
    const insertData = {
      familyName: parishionerData.familyName,
      familyNameKana: parishionerData.familyNameKana,
      firstName: parishionerData.firstName || null,
      firstNameKana: parishionerData.firstNameKana || null,
      email: parishionerData.email || null,
      phone: parishionerData.phone || null,
      cellPhone: parishionerData.cellPhone || null,
      notes: parishionerData.notes || null,
      relationshipType: parishionerData.relationshipType,
      templeId: parishionerData.templeId || 1,
    };
    
    const [parishioner] = await db.insert(parishioners).values(insertData).returning();
    
    // Insert addresses
    const createdAddresses = [];
    for (const addressData of addresses) {
      const [address] = await db
        .insert(parishionerAddresses)
        .values({
          ...addressData,
          parishionerId: parishioner.id,
        })
        .returning();
      createdAddresses.push(address);
    }
    
    return {
      ...parishioner,
      addresses: createdAddresses
    };
  }

  async getParishionerByEmail(email: string): Promise<Parishioner | undefined> {
    const [parishioner] = await db.select().from(parishioners).where(eq(parishioners.email, email));
    return parishioner;
  }

  async setupParishionerPassword(email: string, password: string): Promise<boolean> {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db
      .update(parishioners)
      .set({ password: hashedPassword })
      .where(eq(parishioners.email, email));
    return (result.rowCount ?? 0) > 0;
  }

  async updateParishionerLastLogin(id: number): Promise<void> {
    await db
      .update(parishioners)
      .set({ lastLoginAt: new Date() })
      .where(eq(parishioners.id, id));
  }

  async updateParishioner(id: number, updates: Partial<InsertParishioner>): Promise<Parishioner | undefined> {
    const [parishioner] = await db.update(parishioners).set(updates).where(eq(parishioners.id, id)).returning();
    return parishioner;
  }

  async deleteParishioner(id: number): Promise<boolean> {
    // Delete all related records first (CASCADE delete behavior)
    await db.delete(visits).where(eq(visits.parishionerId, id));
    await db.delete(memorialRecords).where(eq(memorialRecords.parishionerId, id));
    await db.delete(events).where(eq(events.parishionerId, id));
    
    // Finally delete the parishioner
    const result = await db.delete(parishioners).where(eq(parishioners.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async searchParishioners(query: string): Promise<Parishioner[]> {
    return await db.select().from(parishioners);
  }

  // Visit methods - Placeholder implementations
  async getVisit(id: number): Promise<Visit | undefined> {
    const [visit] = await db.select().from(visits).where(eq(visits.id, id));
    return visit;
  }

  async getAllVisits(): Promise<VisitWithRelations[]> {
    const result = await db
      .select({
        id: visits.id,
        parishionerId: visits.parishionerId,
        staffId: visits.staffId,
        visitedAt: visits.visitedAt,
        visitType: visits.visitType,
        remarks: visits.remarks,
        createdAt: visits.createdAt,
        parishioner: {
          id: parishioners.id,
          familyName: parishioners.familyName,
          firstName: parishioners.firstName,
          templeId: parishioners.templeId,
        },
        staff: {
          id: users.id,
          lastName: users.lastName,
          firstName: users.firstName,
          email: users.email,
        }
      })
      .from(visits)
      .leftJoin(parishioners, eq(visits.parishionerId, parishioners.id))
      .leftJoin(users, eq(visits.staffId, users.id));

    return result.map(row => ({
      id: row.id,
      parishionerId: row.parishionerId,
      staffId: row.staffId,
      visitedAt: row.visitedAt,
      visitType: row.visitType,
      remarks: row.remarks,
      createdAt: row.createdAt,
      parishioner: row.parishioner!,
      staff: row.staff!,
    }));
  }

  async getVisitsByParishioner(parishionerId: number): Promise<VisitWithRelations[]> {
    const result = await db
      .select({
        id: visits.id,
        parishionerId: visits.parishionerId,
        staffId: visits.staffId,
        visitedAt: visits.visitedAt,
        visitType: visits.visitType,
        remarks: visits.remarks,
        createdAt: visits.createdAt,
        parishioner: {
          id: parishioners.id,
          familyName: parishioners.familyName,
          firstName: parishioners.firstName,
          templeId: parishioners.templeId,
        },
        staff: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        },
      })
      .from(visits)
      .leftJoin(parishioners, eq(visits.parishionerId, parishioners.id))
      .leftJoin(users, eq(visits.staffId, users.id))
      .where(eq(visits.parishionerId, parishionerId))
      .orderBy(visits.visitedAt);

    return result.map((row) => ({
      id: row.id,
      parishionerId: row.parishionerId,
      staffId: row.staffId,
      visitedAt: row.visitedAt,
      visitType: row.visitType,
      remarks: row.remarks,
      createdAt: row.createdAt,
      parishioner: row.parishioner!,
      staff: row.staff!,
    }));
  }

  async getVisitsByStaff(staffId: number): Promise<VisitWithRelations[]> {
    return [];
  }

  async createVisit(visitData: InsertVisit): Promise<Visit> {
    const [visit] = await db.insert(visits).values(visitData).returning();
    return visit;
  }

  async updateVisit(id: number, updates: Partial<InsertVisit>): Promise<Visit | undefined> {
    const [visit] = await db.update(visits).set(updates).where(eq(visits.id, id)).returning();
    return visit;
  }

  async deleteVisit(id: number): Promise<boolean> {
    const result = await db.delete(visits).where(eq(visits.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getRecentVisits(limit: number = 10): Promise<VisitWithRelations[]> {
    return [];
  }

  // Memorial record methods - Placeholder implementations
  async getMemorialRecord(id: number): Promise<MemorialRecord | undefined> {
    const [record] = await db.select().from(memorialRecords).where(eq(memorialRecords.id, id));
    return record;
  }

  async getAllMemorialRecords(): Promise<MemorialRecordWithParishioner[]> {
    const result = await db
      .select({
        id: memorialRecords.id,
        parishionerId: memorialRecords.parishionerId,
        posthumousName: memorialRecords.posthumousName,
        secularName: memorialRecords.secularName,
        deathDate: memorialRecords.deathDate,
        relationship: memorialRecords.relationship,
        remarks: memorialRecords.remarks,
        createdAt: memorialRecords.createdAt,
        parishioner: {
          id: parishioners.id,
          familyName: parishioners.familyName,
          firstName: parishioners.firstName,
          templeId: parishioners.templeId,
        }
      })
      .from(memorialRecords)
      .leftJoin(parishioners, eq(memorialRecords.parishionerId, parishioners.id));

    return result;
  }

  async getMemorialRecordsByParishioner(parishionerId: number): Promise<MemorialRecord[]> {
    return [];
  }

  async createMemorialRecord(recordData: InsertMemorialRecord): Promise<MemorialRecord> {
    const [record] = await db.insert(memorialRecords).values(recordData).returning();
    return record;
  }

  async updateMemorialRecord(id: number, updates: Partial<InsertMemorialRecord>): Promise<MemorialRecord | undefined> {
    const [record] = await db.update(memorialRecords).set(updates).where(eq(memorialRecords.id, id)).returning();
    return record;
  }

  async deleteMemorialRecord(id: number): Promise<boolean> {
    const result = await db.delete(memorialRecords).where(eq(memorialRecords.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getUpcomingMemorialDates(): Promise<MemorialRecordWithParishioner[]> {
    return [];
  }

  // Event methods - Placeholder implementations
  async getEvent(id: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event;
  }

  async getAllEvents(): Promise<EventWithRelations[]> {
    const result = await db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        startTime: events.startTime,
        endTime: events.endTime,
        location: events.location,
        eventType: events.eventType,
        parishionerId: events.parishionerId,
        createdBy: events.createdBy,
        isAllDay: events.isAllDay,
        recurrence: events.recurrence,
        color: events.color,
        createdAt: events.createdAt,
        updatedAt: events.updatedAt,
        createdByUser: {
          id: users.id,
          lastName: users.lastName,
          firstName: users.firstName,
          email: users.email,
        },
        parishioner: {
          id: parishioners.id,
          familyName: parishioners.familyName,
          firstName: parishioners.firstName,
        }
      })
      .from(events)
      .leftJoin(users, eq(events.createdBy, users.id))
      .leftJoin(parishioners, eq(events.parishionerId, parishioners.id));

    return result.map(row => ({
      id: row.id,
      title: row.title,
      description: row.description,
      startTime: row.startTime,
      endTime: row.endTime,
      location: row.location,
      eventType: row.eventType,
      parishionerId: row.parishionerId,
      isAllDay: row.isAllDay,
      recurrence: row.recurrence,
      color: row.color,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      createdByUser: row.createdByUser,
      parishioner: row.parishioner,
    }));
  }

  async getEventsByDateRange(startDate: Date, endDate: Date): Promise<EventWithRelations[]> {
    return [];
  }

  async getEventsByMonth(year: number, month: number): Promise<EventWithRelations[]> {
    return [];
  }

  async createEvent(eventData: InsertEvent): Promise<Event> {
    const [event] = await db.insert(events).values(eventData).returning();
    return event;
  }

  async updateEvent(id: number, updates: Partial<InsertEvent>): Promise<Event | undefined> {
    const [event] = await db.update(events).set(updates).where(eq(events.id, id)).returning();
    return event;
  }

  async deleteEvent(id: number): Promise<boolean> {
    const result = await db.delete(events).where(eq(events.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getUpcomingEvents(limit: number = 10): Promise<EventWithRelations[]> {
    return [];
  }
}

export class MemStorage implements IStorage {
  private temples: Map<number, Temple>;
  private users: Map<number, User>;
  private parishioners: Map<number, Parishioner>;
  private parishionerAddresses: Map<number, ParishionerAddress>;
  private visits: Map<number, Visit>;
  private memorialRecords: Map<number, MemorialRecord>;
  private events: Map<number, Event>;
  private currentTempleId: number = 1;
  private currentUserId: number = 1;
  private currentParishionerId: number = 1;
  private currentAddressId: number = 1;
  private currentVisitId: number = 1;
  private currentMemorialId: number = 1;
  private currentEventId: number = 1;

  constructor() {
    this.temples = new Map();
    this.users = new Map();
    this.parishioners = new Map();
    this.parishionerAddresses = new Map();
    this.visits = new Map();
    this.memorialRecords = new Map();
    this.events = new Map();
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    // Create default temple
    const temple: Temple = {
      id: 1,
      name: "サンプル寺院",
      postalCode: "100-0001",
      prefecture: "東京都",
      city: "千代田区",
      address: "千代田1-1-1",
      phone: "03-1234-5678",
      email: "info@temple.jp",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.temples.set(temple.id, temple);

    // Create default admin user with pre-hashed password for admin123
    const adminUser: User = {
      id: this.currentUserId++,
      lastName: "管理者",
      lastNameKana: "カンリシャ",
      firstName: "寺院",
      firstNameKana: "ジイン",
      age: 45,
      gender: "男性",
      email: "admin@temple.org",
      password: "$2b$10$9hU.8DAQAiW5Qpi9DpOwR.MG5sY0.MoVoSUPalJNINiRgKY2V3Obi", // admin123
      isActive: true,
      inviteToken: null,
      inviteExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(adminUser.id, adminUser);

    // Create sample parishioners
    const sampleParishioners = [
      {
        familyName: "田中",
        familyNameKana: "タナカ",
        firstName: "太郎",
        firstNameKana: "タロウ",
        email: "tanaka@example.com",
        phone: "03-1234-5678",
        cellPhone: "090-1234-5678",
        postalCode: "100-0001",
        prefecture: "東京都",
        city: "千代田区",
        address: "千代田1-2-3",
        relationshipType: "danka",
        notes: "",
      },
      {
        familyName: "佐藤",
        familyNameKana: "サトウ",
        firstName: "花子",
        firstNameKana: "ハナコ",
        email: "sato@example.com",
        phone: "03-5678-9012",
        cellPhone: "",
        postalCode: "100-0002",
        prefecture: "東京都",
        city: "千代田区",
        address: "千代田2-3-4",
        relationshipType: "sponsor",
        notes: "",
      },
      {
        familyName: "鈴木",
        familyNameKana: "スズキ",
        firstName: "一郎",
        firstNameKana: "イチロウ",
        email: "suzuki@example.com",
        phone: "03-9876-5432",
        cellPhone: "080-9876-5432",
        postalCode: "100-0003",
        prefecture: "東京都",
        city: "千代田区",
        address: "千代田3-4-5",
        relationshipType: "danka",
        notes: "定期参拝者",
      },
    ];

    for (const parishionerData of sampleParishioners) {
      const parishioner: Parishioner = {
        id: this.currentParishionerId++,
        ...parishionerData,
        templeId: 1,
        password: null,
        isActive: true,
        lastLoginAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.parishioners.set(parishioner.id, parishioner);
    }

    // Create a test parishioner with pre-configured password for testing
    const testParishioner: Parishioner = {
      id: this.currentParishionerId++,
      familyName: "テスト",
      familyNameKana: "テスト",
      firstName: "檀家",
      firstNameKana: "ダンカ",
      email: "test@danka.com",
      phone: "03-0000-0000",
      cellPhone: "080-0000-0000",
      notes: "テスト用檀家アカウント",
      relationshipType: "danka",
      templeId: 1,
      password: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password: "password"
      isActive: true,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.parishioners.set(testParishioner.id, testParishioner);

    // Create sample visit records
    const sampleVisits = [
      {
        parishionerId: 1, // 田中太郎
        staffId: 1, // 管理者
        visitedAt: new Date(2024, 5, 10, 14, 30),
        visitType: "memorial_service",
        remarks: "年忌法要を執り行いました",
      },
      {
        parishionerId: 2, // 佐藤花子
        staffId: 1, // 管理者
        visitedAt: new Date(2024, 5, 15, 10, 0),
        visitType: "monthly_offering",
        remarks: "月参りのお参りでした",
      },
      {
        parishionerId: 3, // 鈴木一郎
        staffId: 1, // 管理者
        visitedAt: new Date(2024, 5, 20, 16, 0),
        visitType: "consultation",
        remarks: "仏事に関するご相談",
      },
    ];

    for (const visitData of sampleVisits) {
      const visit: Visit = {
        id: this.currentVisitId++,
        ...visitData,
        remarks: visitData.remarks || null,
        createdAt: new Date(),
      };
      this.visits.set(visit.id, visit);
    }
  }

  // Temple methods
  async registerTempleAndUser(templeData: TempleRegistration, userData: UserRegistration): Promise<{ temple: Temple; user: User }> {
    const temple: Temple = {
      id: this.currentTempleId++,
      name: templeData.name,
      postalCode: templeData.postalCode,
      prefecture: templeData.prefecture,
      city: templeData.city,
      address: templeData.address,
      phone: templeData.phone,
      email: templeData.email,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.temples.set(temple.id, temple);

    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const user: User = {
      id: this.currentUserId++,
      lastName: userData.lastName,
      lastNameKana: userData.lastNameKana,
      firstName: userData.firstName,
      firstNameKana: userData.firstNameKana,
      age: userData.age,
      gender: userData.gender,
      email: userData.email,
      password: hashedPassword,
      isActive: true,
      inviteToken: null,
      inviteExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(user.id, user);

    return { temple, user };
  }

  async getTemple(id: number): Promise<Temple | undefined> {
    return this.temples.get(id);
  }

  async createTemple(templeData: InsertTemple): Promise<Temple> {
    const temple: Temple = {
      id: this.currentTempleId++,
      ...templeData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.temples.set(temple.id, temple);
    return temple;
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const user: User = {
      ...insertUser,
      id: this.currentUserId++,
      password: hashedPassword,
      createdAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;

    const updatedUser = { ...user, ...updates };
    if (updates.password) {
      updatedUser.password = await bcrypt.hash(updates.password, 10);
    }
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async deleteUser(id: number): Promise<boolean> {
    return this.users.delete(id);
  }

  async getAllStaff(): Promise<User[]> {
    return Array.from(this.users.values()).filter(user => user.isActive);
  }

  // Parishioner methods
  async getParishioner(id: number): Promise<ParishionerWithAddresses | undefined> {
    const parishioner = this.parishioners.get(id);
    if (!parishioner) return undefined;
    
    const addresses = Array.from(this.parishionerAddresses.values())
      .filter(addr => addr.parishionerId === id);
    
    return {
      ...parishioner,
      addresses
    };
  }

  async getAllParishioners(): Promise<ParishionerWithAddresses[]> {
    const parishioners = Array.from(this.parishioners.values());
    return parishioners.map(parishioner => {
      const addresses = Array.from(this.parishionerAddresses.values())
        .filter(addr => addr.parishionerId === parishioner.id);
      return {
        ...parishioner,
        addresses
      };
    });
  }

  async createParishioner(insertParishioner: InsertParishioner, addresses: InsertParishionerAddress[]): Promise<ParishionerWithAddresses> {
    const parishioner: Parishioner = {
      ...insertParishioner,
      id: this.currentParishionerId++,
      createdAt: new Date(),
      updatedAt: new Date(),
      templeId: insertParishioner.templeId || 1,
      email: insertParishioner.email || null,
      phone: insertParishioner.phone || null,
      cellPhone: insertParishioner.cellPhone || null,
      notes: insertParishioner.notes || null,
    };
    this.parishioners.set(parishioner.id, parishioner);
    
    // Create addresses
    const createdAddresses: ParishionerAddress[] = [];
    for (const addressData of addresses) {
      const address: ParishionerAddress = {
        id: this.currentAddressId++,
        parishionerId: parishioner.id,
        postalCode: addressData.postalCode || null,
        prefecture: addressData.prefecture || null,
        city: addressData.city || null,
        address: addressData.address || null,
        isPrimary: addressData.isPrimary || false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.parishionerAddresses.set(address.id, address);
      createdAddresses.push(address);
    }
    
    return {
      ...parishioner,
      addresses: createdAddresses
    };
  }

  async getParishionerByEmail(email: string): Promise<Parishioner | undefined> {
    return Array.from(this.parishioners.values()).find(p => p.email === email);
  }

  async setupParishionerPassword(email: string, password: string): Promise<boolean> {
    const parishioner = await this.getParishionerByEmail(email);
    if (!parishioner) return false;
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const updatedParishioner = { ...parishioner, password: hashedPassword };
    this.parishioners.set(parishioner.id, updatedParishioner);
    return true;
  }

  async updateParishionerLastLogin(id: number): Promise<void> {
    const parishioner = this.parishioners.get(id);
    if (parishioner) {
      const updatedParishioner = { ...parishioner, lastLoginAt: new Date() };
      this.parishioners.set(id, updatedParishioner);
    }
  }

  async updateParishioner(id: number, updates: Partial<InsertParishioner>): Promise<Parishioner | undefined> {
    const parishioner = this.parishioners.get(id);
    if (!parishioner) return undefined;

    const updatedParishioner = { ...parishioner, ...updates };
    this.parishioners.set(id, updatedParishioner);
    return updatedParishioner;
  }

  async deleteParishioner(id: number): Promise<boolean> {
    // Delete all related records first (CASCADE delete behavior)
    
    // Delete visits for this parishioner
    for (const [visitId, visit] of this.visits) {
      if (visit.parishionerId === id) {
        this.visits.delete(visitId);
      }
    }
    
    // Delete memorial records for this parishioner
    for (const [recordId, record] of this.memorialRecords) {
      if (record.parishionerId === id) {
        this.memorialRecords.delete(recordId);
      }
    }
    
    // Delete events for this parishioner
    for (const [eventId, event] of this.events) {
      if (event.parishionerId === id) {
        this.events.delete(eventId);
      }
    }
    
    // Finally delete the parishioner
    return this.parishioners.delete(id);
  }

  async searchParishioners(query: string): Promise<ParishionerWithAddresses[]> {
    const lowerQuery = query.toLowerCase();
    const filtered = Array.from(this.parishioners.values()).filter(p =>
      p.familyName.toLowerCase().includes(lowerQuery) ||
      p.firstName.toLowerCase().includes(lowerQuery) ||
      p.familyNameKana.toLowerCase().includes(lowerQuery) ||
      p.firstNameKana.toLowerCase().includes(lowerQuery) ||
      (p.email && p.email.toLowerCase().includes(lowerQuery))
    );
    
    return filtered.map(parishioner => {
      const addresses = Array.from(this.parishionerAddresses.values())
        .filter(addr => addr.parishionerId === parishioner.id);
      return {
        ...parishioner,
        addresses
      };
    });
  }

  // Visit methods
  async getVisit(id: number): Promise<Visit | undefined> {
    return this.visits.get(id);
  }

  async getAllVisits(): Promise<VisitWithRelations[]> {
    return Array.from(this.visits.values()).map(visit => {
      const parishioner = this.parishioners.get(visit.parishionerId);
      const staff = this.users.get(visit.staffId);
      
      return {
        ...visit,
        parishioner: parishioner!,
        staff: staff || {
          id: 0,
          lastName: "未設定",
          firstName: "スタッフ",
          email: "",
          role: "staff"
        } as any,
      };
    }).filter(v => v.parishioner);
  }

  async getVisitsByParishioner(parishionerId: number): Promise<VisitWithRelations[]> {
    const visits = Array.from(this.visits.values()).filter(v => v.parishionerId === parishionerId);
    return visits.map(visit => {
      const parishioner = this.parishioners.get(visit.parishionerId);
      const staff = this.users.get(visit.staffId);
      
      return {
        ...visit,
        parishioner: parishioner!,
        staff: staff || {
          id: 0,
          lastName: "未設定",
          firstName: "スタッフ",
          email: "",
          role: "staff"
        } as any,
      };
    }).filter(v => v.parishioner);
  }

  async getVisitsByStaff(staffId: number): Promise<VisitWithRelations[]> {
    const visits = Array.from(this.visits.values()).filter(v => v.staffId === staffId);
    return visits.map(visit => ({
      ...visit,
      parishioner: this.parishioners.get(visit.parishionerId)!,
      staff: this.users.get(visit.staffId)!,
    })).filter(v => v.parishioner && v.staff);
  }

  async createVisit(insertVisit: InsertVisit): Promise<Visit> {
    const visit: Visit = {
      ...insertVisit,
      id: this.currentVisitId++,
      createdAt: new Date(),
    };
    this.visits.set(visit.id, visit);
    return visit;
  }

  async updateVisit(id: number, updates: Partial<InsertVisit>): Promise<Visit | undefined> {
    const visit = this.visits.get(id);
    if (!visit) return undefined;

    const updatedVisit = { ...visit, ...updates };
    this.visits.set(id, updatedVisit);
    return updatedVisit;
  }

  async deleteVisit(id: number): Promise<boolean> {
    return this.visits.delete(id);
  }

  async getRecentVisits(limit: number = 10): Promise<VisitWithRelations[]> {
    const allVisits = await this.getAllVisits();
    return allVisits
      .sort((a, b) => new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime())
      .slice(0, limit);
  }

  // Memorial record methods
  async getMemorialRecord(id: number): Promise<MemorialRecord | undefined> {
    return this.memorialRecords.get(id);
  }

  async getAllMemorialRecords(): Promise<MemorialRecordWithParishioner[]> {
    return Array.from(this.memorialRecords.values()).map(record => ({
      ...record,
      parishioner: this.parishioners.get(record.parishionerId)!,
    })).filter(r => r.parishioner);
  }

  async getMemorialRecordsByParishioner(parishionerId: number): Promise<MemorialRecord[]> {
    return Array.from(this.memorialRecords.values()).filter(r => r.parishionerId === parishionerId);
  }

  async createMemorialRecord(insertRecord: InsertMemorialRecord): Promise<MemorialRecord> {
    const record: MemorialRecord = {
      ...insertRecord,
      id: this.currentMemorialId++,
      createdAt: new Date(),
    };
    this.memorialRecords.set(record.id, record);
    return record;
  }

  async updateMemorialRecord(id: number, updates: Partial<InsertMemorialRecord>): Promise<MemorialRecord | undefined> {
    const record = this.memorialRecords.get(id);
    if (!record) return undefined;

    const updatedRecord = { ...record, ...updates };
    this.memorialRecords.set(id, updatedRecord);
    return updatedRecord;
  }

  async deleteMemorialRecord(id: number): Promise<boolean> {
    return this.memorialRecords.delete(id);
  }

  async getUpcomingMemorialDates(): Promise<MemorialRecordWithParishioner[]> {
    const allRecords = await this.getAllMemorialRecords();
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
    
    return allRecords.filter(record => {
      const deathDate = new Date(record.deathDate);
      const thisYearDate = new Date(now.getFullYear(), deathDate.getMonth(), deathDate.getDate());
      return thisYearDate >= now && thisYearDate <= nextMonth;
    }).sort((a, b) => new Date(a.deathDate).getTime() - new Date(b.deathDate).getTime());
  }

  // Event methods
  async getEvent(id: number): Promise<Event | undefined> {
    return this.events.get(id);
  }

  async getAllEvents(): Promise<EventWithRelations[]> {
    const eventsArray = Array.from(this.events.values());
    const result: EventWithRelations[] = [];
    
    for (const event of eventsArray) {
      const createdByUser = this.users.get(event.createdBy);
      const parishioner = event.parishionerId ? this.parishioners.get(event.parishionerId) : undefined;
      
      if (createdByUser) {
        result.push({
          ...event,
          createdByUser,
          parishioner,
        });
      }
    }
    
    return result.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }

  async getEventsByDateRange(startDate: Date, endDate: Date): Promise<EventWithRelations[]> {
    const allEvents = await this.getAllEvents();
    return allEvents.filter(event => {
      const eventStart = new Date(event.startTime);
      return eventStart >= startDate && eventStart <= endDate;
    });
  }

  async getEventsByMonth(year: number, month: number): Promise<EventWithRelations[]> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);
    return this.getEventsByDateRange(startDate, endDate);
  }

  async createEvent(insertEvent: InsertEvent): Promise<Event> {
    const event: Event = {
      id: this.currentEventId++,
      ...insertEvent,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.events.set(event.id, event);
    return event;
  }

  async updateEvent(id: number, updates: Partial<InsertEvent>): Promise<Event | undefined> {
    const event = this.events.get(id);
    if (!event) return undefined;
    
    const updatedEvent: Event = {
      ...event,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.events.set(id, updatedEvent);
    return updatedEvent;
  }

  async deleteEvent(id: number): Promise<boolean> {
    return this.events.delete(id);
  }

  async getUpcomingEvents(limit: number = 10): Promise<EventWithRelations[]> {
    const now = new Date();
    const allEvents = await this.getAllEvents();
    
    return allEvents
      .filter(event => new Date(event.startTime) >= now)
      .slice(0, limit);
  }
}

export const storage = new DatabaseStorage();
