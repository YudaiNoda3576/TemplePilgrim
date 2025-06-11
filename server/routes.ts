import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { 
  loginSchema, 
  parishionerLoginSchema,
  parishionerPasswordSetupSchema,
  insertParishionerSchema,
  insertParishionerAddressSchema,
  insertVisitSchema, 
  insertMemorialRecordSchema,
  insertEventSchema,
  inviteStaffSchema,
  insertUserSchema,
  templeRegistrationSchema,
  userRegistrationSchema 
} from "@shared/schema";
import { nanoid } from "nanoid";

const JWT_SECRET = process.env.JWT_SECRET || "temple-management-secret-key";

interface AuthRequest extends Request {
  user?: { id: number; email: string; role: string };
}

// Middleware to verify JWT token
const authenticateToken = async (req: AuthRequest, res: Response, next: Function) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await storage.getUser(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    
    // Check if user has is_active field and validate it
    const isActive = user.isActive !== undefined ? user.isActive : true;
    if (!isActive) {
      return res.status(401).json({ message: "User account is inactive" });
    }
    
    req.user = { id: user.id, email: user.email, role: decoded.role || "staff" };
    next();
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(403).json({ message: "Invalid token" });
  }
};

// Middleware to check admin role
const requireAdmin = (req: AuthRequest, res: Response, next: Function) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Registration route
  app.post("/api/register", async (req: Request, res: Response) => {
    try {
      console.log("Registration request received:", JSON.stringify(req.body, null, 2));
      const { temple, user } = req.body;
      
      // Validate temple data
      const templeResult = templeRegistrationSchema.safeParse(temple);
      if (!templeResult.success) {
        console.log("Temple validation errors:", templeResult.error.errors);
        return res.status(400).json({ 
          message: "寺院情報の入力に誤りがあります",
          errors: templeResult.error.errors 
        });
      }

      // Validate user data
      const userResult = userRegistrationSchema.safeParse(user);
      if (!userResult.success) {
        console.log("User validation errors:", userResult.error.errors);
        return res.status(400).json({ 
          message: "ユーザー情報の入力に誤りがあります",
          errors: userResult.error.errors 
        });
      }

      console.log("Validation passed, checking existing user...");
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(userResult.data.email);
      if (existingUser) {
        console.log("User already exists:", userResult.data.email);
        return res.status(400).json({ 
          message: "このメールアドレスは既に登録されています" 
        });
      }

      console.log("Creating temple and user...");
      
      // Register temple and user
      const result = await storage.registerTempleAndUser(
        templeResult.data,
        userResult.data
      );

      console.log("Registration successful:", {
        templeId: result.temple.id,
        userId: result.user.id
      });

      res.status(201).json({
        message: "登録が完了しました",
        temple: result.temple,
        user: {
          id: result.user.id,
          email: result.user.email,
          lastName: result.user.lastName,
          firstName: result.user.firstName,
          role: result.user.role
        }
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ 
        message: "登録中にエラーが発生しました。しばらく経ってから再度お試しください。" 
      });
    }
  });

  // Authentication routes
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      console.log("Login request body:", req.body);
      
      const parseResult = loginSchema.safeParse(req.body);
      if (!parseResult.success) {
        console.log("Login validation errors:", parseResult.error.errors);
        return res.status(400).json({ 
          message: "入力データに誤りがあります",
          errors: parseResult.error.errors 
        });
      }

      const { email, password } = parseResult.data;
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "メールアドレスまたはパスワードが正しくありません" });
      }

      if (!user.isActive) {
        return res.status(401).json({ message: "アカウントが無効になっています" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "メールアドレスまたはパスワードが正しくありません" });
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: "admin" },
        JWT_SECRET,
        { expiresIn: "24h" }
      );

      res.json({
        token,
        user: {
          id: user.id,
          lastName: user.lastName,
          firstName: user.firstName,
          email: user.email,
          role: "admin",
        },
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "ログイン処理中にエラーが発生しました" });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUser(req.user!.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // For now, assign admin role to the first user (admin@temple.org)
      // In a real implementation, you would query the templeUsers table for the role
      const role = user.email === "admin@temple.org" ? "admin" : "staff";

      res.json({
        id: user.id,
        lastName: user.lastName,
        firstName: user.firstName,
        email: user.email,
        role: role,
        name: `${user.lastName} ${user.firstName}`,
      });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Parishioner authentication routes
  app.post("/api/parishioner/login", async (req: Request, res: Response) => {
    try {
      const parseResult = parishionerLoginSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "入力データに誤りがあります",
          errors: parseResult.error.errors 
        });
      }

      const { email, password } = parseResult.data;
      
      const parishioner = await storage.getParishionerByEmail(email);
      if (!parishioner || !parishioner.password) {
        return res.status(401).json({ message: "メールアドレスまたはパスワードが正しくありません" });
      }

      if (!parishioner.isActive) {
        return res.status(401).json({ message: "アカウントが無効になっています" });
      }

      const isValidPassword = await bcrypt.compare(password, parishioner.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "メールアドレスまたはパスワードが正しくありません" });
      }

      // Update last login time
      await storage.updateParishionerLastLogin(parishioner.id);

      const token = jwt.sign(
        { 
          id: parishioner.id, 
          email: parishioner.email, 
          type: "parishioner" 
        },
        JWT_SECRET,
        { expiresIn: "24h" }
      );

      res.json({
        token,
        parishioner: {
          id: parishioner.id,
          email: parishioner.email,
          familyName: parishioner.familyName,
          firstName: parishioner.firstName,
          familyNameKana: parishioner.familyNameKana,
          firstNameKana: parishioner.firstNameKana,
        },
      });
    } catch (error) {
      console.error("Parishioner login error:", error);
      res.status(500).json({ message: "ログイン処理中にエラーが発生しました" });
    }
  });

  app.post("/api/parishioner/setup-password", async (req: Request, res: Response) => {
    try {
      const parseResult = parishionerPasswordSetupSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "入力データに誤りがあります",
          errors: parseResult.error.errors 
        });
      }

      const { email, password } = parseResult.data;
      
      const parishioner = await storage.getParishionerByEmail(email);
      if (!parishioner) {
        return res.status(404).json({ message: "指定されたメールアドレスの檀家が見つかりません" });
      }

      if (parishioner.password) {
        return res.status(400).json({ message: "このアカウントは既にパスワードが設定されています" });
      }

      const success = await storage.setupParishionerPassword(email, password);
      if (!success) {
        return res.status(500).json({ message: "パスワードの設定に失敗しました" });
      }

      res.json({ message: "パスワードが正常に設定されました" });
    } catch (error) {
      console.error("Password setup error:", error);
      res.status(500).json({ message: "パスワード設定中にエラーが発生しました" });
    }
  });

  // Staff management routes (Admin only)
  app.get("/api/staff", authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const staff = await storage.getAllStaff();
      const staffWithoutPasswords = staff.map(({ password, ...user }) => ({
        ...user,
        role: user.email === "admin@temple.org" ? "admin" : "staff" // Assign roles based on email for now
      }));
      res.json(staffWithoutPasswords);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/staff/invite", authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const { name, email, role } = inviteStaffSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      // Generate invite token
      const inviteToken = nanoid(32);
      const inviteExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      // Create temporary password (will be changed on first login)
      const tempPassword = nanoid(12);
      
      // Split name into lastName and firstName
      const nameParts = name.trim().split(' ');
      const lastName = nameParts[0] || name;
      const firstName = nameParts.slice(1).join(' ') || '';
      
      const newUser = await storage.createUser({
        lastName,
        lastNameKana: lastName, // Default to same as lastName
        firstName: firstName || '招待',
        firstNameKana: firstName || 'しょうたい', // Default kana
        age: 30, // Default age
        gender: 'male', // Default gender
        email,
        password: tempPassword,
        role,
        isActive: false,
        inviteToken,
        inviteExpires,
        templeId: 1,
      });

      // In a real app, you would send an email here
      res.json({ 
        message: "Invitation sent successfully",
        inviteToken, // In production, this would be sent via email
        tempPassword, // In production, this would be handled securely
      });
    } catch (error) {
      console.error("Staff invitation error:", error);
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  app.post("/api/staff/accept-invite", async (req: Request, res: Response) => {
    try {
      const { inviteToken, password } = req.body;
      
      const user = await storage.getUserByEmail(req.body.email);
      if (!user || user.inviteToken !== inviteToken) {
        return res.status(400).json({ message: "Invalid invitation" });
      }

      if (user.inviteExpires && new Date() > user.inviteExpires) {
        return res.status(400).json({ message: "Invitation expired" });
      }

      await storage.updateUser(user.id, {
        password,
        isActive: true,
        inviteToken: null,
        inviteExpires: null,
      });

      res.json({ message: "Account activated successfully" });
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      console.log("Fetching dashboard stats...");
      
      const allVisits = await storage.getAllVisits();
      console.log("Visits fetched:", allVisits.length);
      
      const allParishioners = await storage.getAllParishioners();
      console.log("Parishioners fetched:", allParishioners.length);
      
      const allMemorialRecords = await storage.getAllMemorialRecords();
      console.log("Memorial records fetched:", allMemorialRecords.length);
      
      const allStaff = await storage.getAllStaff();
      console.log("Staff fetched:", allStaff.length);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayVisits = allVisits.filter(visit => {
        const visitDate = new Date(visit.visitedAt);
        return visitDate >= today && visitDate < tomorrow;
      });

      const stats = {
        todayVisits: todayVisits.length,
        totalParishioners: allParishioners.length,
        memorialRecords: allMemorialRecords.length,
        activeStaff: allStaff.filter(s => s.isActive).length,
      };
      
      console.log("Stats calculated:", stats);
      res.json(stats);
    } catch (error) {
      console.error("Dashboard stats error:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  // Parishioner routes
  app.get("/api/parishioners", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const { search } = req.query;
      let parishioners;
      
      if (search && typeof search === "string") {
        parishioners = await storage.searchParishioners(search);
      } else {
        parishioners = await storage.getAllParishioners();
      }
      
      res.json(parishioners);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/parishioners/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const parishioner = await storage.getParishioner(id);
      
      if (!parishioner) {
        return res.status(404).json({ message: "Parishioner not found" });
      }
      
      res.json(parishioner);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/parishioners", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      console.log("Received parishioner data:", req.body);
      
      const { addresses, ...parishionerData } = req.body;
      
      // Add templeId from authenticated user context
      const parishionerWithTemple = {
        ...parishionerData,
        templeId: 1 // Default temple ID for now
      };
      
      const validatedParishioner = insertParishionerSchema.parse(parishionerWithTemple);
      
      // Validate addresses or provide default
      const validatedAddresses = addresses?.map((addr: any) => 
        insertParishionerAddressSchema.parse(addr)
      ) || [{ postalCode: "", prefecture: "", city: "", address: "", isPrimary: true }];
      
      console.log("Validated parishioner:", validatedParishioner);
      console.log("Validated addresses:", validatedAddresses);
      
      const parishioner = await storage.createParishioner(validatedParishioner, validatedAddresses);
      res.status(201).json(parishioner);
    } catch (error) {
      console.error("Parishioner creation error:", error);
      if (error instanceof Error) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(400).json({ message: "Invalid request data" });
      }
    }
  });

  app.put("/api/parishioners/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = insertParishionerSchema.partial().parse(req.body);
      const parishioner = await storage.updateParishioner(id, updates);
      
      if (!parishioner) {
        return res.status(404).json({ message: "Parishioner not found" });
      }
      
      res.json(parishioner);
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  app.delete("/api/parishioners/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteParishioner(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Parishioner not found" });
      }
      
      res.json({ message: "Parishioner deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Visit routes
  app.get("/api/visits", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const { parishionerId, staffId, recent } = req.query;
      console.log("Visits API called with params:", { parishionerId, staffId, recent });
      
      let visits;
      if (parishionerId) {
        console.log("Filtering visits by parishionerId:", parseInt(parishionerId as string));
        visits = await storage.getVisitsByParishioner(parseInt(parishionerId as string));
      } else if (staffId) {
        visits = await storage.getVisitsByStaff(parseInt(staffId as string));
      } else if (recent) {
        visits = await storage.getRecentVisits(parseInt(recent as string) || 10);
      } else {
        console.log("Getting all visits (no filter)");
        visits = await storage.getAllVisits();
      }
      
      console.log("Returning visits count:", visits.length);
      res.json(visits);
    } catch (error) {
      console.error("Visits API error:", error);
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/visits/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const visit = await storage.getVisit(id);
      
      if (!visit) {
        return res.status(404).json({ message: "Visit not found" });
      }
      
      res.json(visit);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/visits", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      console.log("Visit creation request body:", req.body);
      const visitData = insertVisitSchema.parse(req.body);
      console.log("Parsed visit data:", visitData);
      const visit = await storage.createVisit(visitData);
      res.status(201).json(visit);
    } catch (error) {
      console.error("Visit creation error:", error);
      res.status(400).json({ message: "Invalid request data", error: error.message });
    }
  });

  app.put("/api/visits/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = insertVisitSchema.partial().parse(req.body);
      const visit = await storage.updateVisit(id, updates);
      
      if (!visit) {
        return res.status(404).json({ message: "Visit not found" });
      }
      
      res.json(visit);
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  app.delete("/api/visits/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteVisit(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Visit not found" });
      }
      
      res.json({ message: "Visit deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Memorial record routes
  app.get("/api/memorial-records", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const { parishionerId, upcoming } = req.query;
      
      let records;
      if (parishionerId) {
        const parishionerRecords = await storage.getMemorialRecordsByParishioner(parseInt(parishionerId as string));
        records = parishionerRecords;
      } else if (upcoming) {
        records = await storage.getUpcomingMemorialDates();
      } else {
        records = await storage.getAllMemorialRecords();
      }
      
      res.json(records);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/memorial-records/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const record = await storage.getMemorialRecord(id);
      
      if (!record) {
        return res.status(404).json({ message: "Memorial record not found" });
      }
      
      res.json(record);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/memorial-records", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      console.log("Memorial record creation request body:", req.body);
      const recordData = insertMemorialRecordSchema.parse(req.body);
      console.log("Parsed memorial record data:", recordData);
      const record = await storage.createMemorialRecord(recordData);
      res.status(201).json(record);
    } catch (error) {
      console.error("Memorial record creation error:", error);
      res.status(400).json({ message: "Invalid request data", error: error.message });
    }
  });

  app.put("/api/memorial-records/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updates = insertMemorialRecordSchema.partial().parse(req.body);
      const record = await storage.updateMemorialRecord(id, updates);
      
      if (!record) {
        return res.status(404).json({ message: "Memorial record not found" });
      }
      
      res.json(record);
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  app.delete("/api/memorial-records/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteMemorialRecord(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Memorial record not found" });
      }
      
      res.json({ message: "Memorial record deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Event routes
  app.get("/api/events", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const { year, month, start, end } = req.query;
      
      if (year && month) {
        const events = await storage.getEventsByMonth(parseInt(year as string), parseInt(month as string));
        res.json(events);
      } else if (start && end) {
        const startDate = new Date(start as string);
        const endDate = new Date(end as string);
        const events = await storage.getEventsByDateRange(startDate, endDate);
        res.json(events);
      } else {
        const events = await storage.getAllEvents();
        res.json(events);
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/events/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const event = await storage.getEvent(id);
      
      if (!event) {
        return res.status(404).json({ error: "イベントが見つかりません" });
      }
      
      res.json(event);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/events", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      console.log("Event creation request body:", req.body);
      const eventData = insertEventSchema.parse({ ...req.body, createdBy: req.user!.id });
      console.log("Parsed event data:", eventData);
      const event = await storage.createEvent(eventData);
      res.status(201).json(event);
    } catch (error: any) {
      console.error("Event creation error:", error);
      res.status(400).json({ message: "Invalid request data", error: error.message });
    }
  });

  app.put("/api/events/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const event = await storage.updateEvent(id, req.body);
      
      if (!event) {
        return res.status(404).json({ error: "イベントが見つかりません" });
      }
      
      res.json(event);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/events/:id", authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteEvent(id);
      
      if (!success) {
        return res.status(404).json({ error: "イベントが見つかりません" });
      }
      
      res.json({ message: "イベントを削除しました" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
