
export type CompensationModel = 'FIXED_COMMISSION' | 'SALARY_PLUS_COMMISSION' | 'TRAINEE' | 'DAILY_WAGE';

export interface SalaryRecord {
  month: string;
  earned: number;
  paid: number;
  status: 'PAID' | 'PARTIAL' | 'UNPAID';
}

export interface Staff {
  id: string;
  name: string;
  avatarUrl: string;
  role: 'Barber' | 'Manager' | 'Trainee';
  
  // Performance Metrics
  weeklyRevenue: number;
  totalUniqueCustomers: number;
  returningCustomers: number;
  
  // Attendance
  isClockedIn: boolean;
  lastClockInTime?: string;
  daysWorked: number; // For Daily Wage calculation
  
  // Contact & Legal
  phone?: string;
  email?: string;
  hiringDate?: string;
  nidNumber?: string;       // National ID
  nidUrl?: string;          // Image URL for NID
  address?: string;         // Residential Address
  emergencyContact?: string; // Emergency Phone

  // Compensation Config (Polymorphic-like fields)
  compensationModel: CompensationModel;
  baseSalary?: number;       // For Salary+Comm
  commissionRate?: number;   // For Salary+Comm (percentage 0-1)
  dailyRate?: number;        // For Daily Wage
  foodAllowance?: number;    // For Trainee
  lodgingCost?: number;      // For Trainee (Internal Cost)
  
  // Payroll State
  paidAmount: number;        // Amount already paid in current cycle
  salaryHistory?: SalaryRecord[]; // Historical records

  // Gamification
  badges?: string[];
}

export interface Service {
  id: string;
  name: string;
  price: number;
  icon: string; // Icon name
  consumables?: {
    itemId: string;
    amount: number; // e.g., 0.02 bottles
  }[];
}

export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  totalStock: number; // Current physical stock
  loggedConsumption: number; // What the system thinks was used
  yieldRatio: number; // e.g., 50 washes per bottle -> 1/50 = 0.02 per wash
  costPerUnit: number;
  lowStockThreshold?: number; // Alert threshold
}

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type PaymentMethod = 'CASH' | 'BKASH' | 'NAGAD' | 'CARD';

export interface Transaction {
  id: string;
  staffId: string;
  // CHANGED: Support multiple services
  services: {
    id: string;
    name: string;
    price: number;
  }[]; 
  timestamp: string; // ISO string
  amount: number; // The actual paid amount (editable)
  originalAmount: number; // The list price total
  customerPhone?: string; // Optional
  status: TransactionStatus;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface PilferageAlert {
  id: string;
  itemId: string;
  itemName: string;
  expectedUsage: number;
  actualUsage: number; // Simulated manual input for demo
  discrepancy: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  timestamp: string;
}

export interface AttendanceRecord {
  id: string;
  staffId: string;
  timestamp: string;
  type: 'CLOCK_IN' | 'CLOCK_OUT';
  verified: boolean; // GPS + Wifi check
  method: 'WIFI_GPS' | 'MANUAL_OVERRIDE';
}

export interface ShopSettings {
  shopName: string;
  shopLogoUrl?: string; // Added shop logo
  currency: string; // Added currency preference
  wifiSSID: string;
  wifiPassword?: string;
  latitude: number;
  longitude: number;
  geofenceRadius: number; // meters
}

// --- AUTH TYPES ---
export type UserRole = 'OWNER' | 'STAFF';

export interface AuthState {
  isAuthenticated: boolean;
  userRole: UserRole | null;
  currentUser: Staff | null; // If staff, this is populated. If owner, null (or mock owner obj)
}
