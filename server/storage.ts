import bcrypt from "bcrypt";
import { 
  users, parishioners, visits, memorialRecords, events,
  type User, type InsertUser, 
  type Parishioner, type InsertParishioner,
  type Visit, type InsertVisit, type VisitWithRelations,
  type MemorialRecord, type InsertMemorialRecord, type MemorialRecordWithParishioner,
  type Event, type InsertEvent, type EventWithRelations
} from "@shared/schema";

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number): Promise<boolean>;
  getAllStaff(): Promise<User[]>;
  
  // Parishioner methods
  getParishioner(id: number): Promise<Parishioner | undefined>;
  getAllParishioners(): Promise<Parishioner[]>;
  createParishioner(parishioner: InsertParishioner): Promise<Parishioner>;
  updateParishioner(id: number, updates: Partial<InsertParishioner>): Promise<Parishioner | undefined>;
  deleteParishioner(id: number): Promise<boolean>;
  searchParishioners(query: string): Promise<Parishioner[]>;
  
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

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private parishioners: Map<number, Parishioner>;
  private visits: Map<number, Visit>;
  private memorialRecords: Map<number, MemorialRecord>;
  private events: Map<number, Event>;
  private currentUserId: number = 1;
  private currentParishionerId: number = 1;
  private currentVisitId: number = 1;
  private currentMemorialId: number = 1;
  private currentEventId: number = 1;

  constructor() {
    this.users = new Map();
    this.parishioners = new Map();
    this.visits = new Map();
    this.memorialRecords = new Map();
    this.events = new Map();
    this.initializeDefaultData();
  }

  private async initializeDefaultData() {
    // Create default admin user
    const hashedPassword = await bcrypt.hash("admin123", 10);
    const adminUser: User = {
      id: this.currentUserId++,
      name: "Temple Administrator",
      email: "admin@temple.org",
      password: hashedPassword,
      role: "admin",
      isActive: true,
      inviteToken: null,
      inviteExpires: null,
      createdAt: new Date(),
    };
    this.users.set(adminUser.id, adminUser);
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
  async getParishioner(id: number): Promise<Parishioner | undefined> {
    return this.parishioners.get(id);
  }

  async getAllParishioners(): Promise<Parishioner[]> {
    return Array.from(this.parishioners.values());
  }

  async createParishioner(insertParishioner: InsertParishioner): Promise<Parishioner> {
    const parishioner: Parishioner = {
      ...insertParishioner,
      id: this.currentParishionerId++,
      createdAt: new Date(),
    };
    this.parishioners.set(parishioner.id, parishioner);
    return parishioner;
  }

  async updateParishioner(id: number, updates: Partial<InsertParishioner>): Promise<Parishioner | undefined> {
    const parishioner = this.parishioners.get(id);
    if (!parishioner) return undefined;

    const updatedParishioner = { ...parishioner, ...updates };
    this.parishioners.set(id, updatedParishioner);
    return updatedParishioner;
  }

  async deleteParishioner(id: number): Promise<boolean> {
    return this.parishioners.delete(id);
  }

  async searchParishioners(query: string): Promise<Parishioner[]> {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.parishioners.values()).filter(p =>
      p.name.toLowerCase().includes(lowerQuery) ||
      p.address?.toLowerCase().includes(lowerQuery) ||
      p.region?.toLowerCase().includes(lowerQuery)
    );
  }

  // Visit methods
  async getVisit(id: number): Promise<Visit | undefined> {
    return this.visits.get(id);
  }

  async getAllVisits(): Promise<VisitWithRelations[]> {
    return Array.from(this.visits.values()).map(visit => ({
      ...visit,
      parishioner: this.parishioners.get(visit.parishionerId)!,
      staff: this.users.get(visit.staffId)!,
    })).filter(v => v.parishioner && v.staff);
  }

  async getVisitsByParishioner(parishionerId: number): Promise<VisitWithRelations[]> {
    const visits = Array.from(this.visits.values()).filter(v => v.parishionerId === parishionerId);
    return visits.map(visit => ({
      ...visit,
      parishioner: this.parishioners.get(visit.parishionerId)!,
      staff: this.users.get(visit.staffId)!,
    })).filter(v => v.parishioner && v.staff);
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

export const storage = new MemStorage();
