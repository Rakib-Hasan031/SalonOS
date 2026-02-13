
import { create } from 'zustand';
import { Staff, Service, Transaction, InventoryItem, PilferageAlert, TransactionStatus, ShopSettings, AuthState, UserRole } from '../types';
import { analyzePilferage } from './logic';
import { SHOP_SSID, SHOP_COORDINATES, GEOFENCE_RADIUS_METERS } from '../constants';

interface StoreState {
  shopSettings: ShopSettings;
  staff: Staff[];
  services: Service[];
  transactions: Transaction[];
  inventory: InventoryItem[];
  alerts: PilferageAlert[];
  auth: AuthState;
  
  // Actions
  updateShopSettings: (settings: Partial<ShopSettings>) => void;

  addTransaction: (transaction: Transaction) => void;
  approveTransaction: (transactionId: string) => void;
  approveTransactions: (transactionIds: string[]) => void; // BULK ACTION
  rejectTransaction: (transactionId: string) => void;
  deleteTransaction: (transactionId: string) => void;
  deleteTransactions: (transactionIds: string[]) => void; // BULK ACTION
  updateTransaction: (transactionId: string, updates: Partial<Transaction>) => void;
  
  updateInventory: (itemId: string, amountUsed: number) => void;
  clockInStaff: (staffId: string) => void;
  clockOutStaff: (staffId: string) => void;
  runPilferageCheck: (itemId: string, physicalCount: number) => void;
  
  // Management Actions
  addService: (service: Service) => void;
  deleteService: (id: string) => void;
  addStaff: (newStaff: Staff) => void;
  deleteStaff: (id: string) => void;
  updateStaff: (id: string, updates: Partial<Staff>) => void;
  payStaff: (id: string, amount: number) => void;
  
  // Inventory Management
  addInventoryItem: (item: InventoryItem) => void;
  updateInventoryItem: (id: string, updates: Partial<InventoryItem>) => void;
  deleteInventoryItem: (id: string) => void;
  restockItem: (id: string, amount: number) => void;

  // Auth Actions
  login: (role: UserRole, identifier: string) => boolean;
  logout: () => void;
}

const INITIAL_SETTINGS: ShopSettings = {
  shopName: "Naapit OS - Gulshan",
  shopLogoUrl: undefined,
  currency: "৳",
  wifiSSID: SHOP_SSID,
  wifiPassword: "ChangeMe123", // Default mock password
  latitude: SHOP_COORDINATES.latitude,
  longitude: SHOP_COORDINATES.longitude,
  geofenceRadius: GEOFENCE_RADIUS_METERS
};

// Initial Mock Data
const INITIAL_STAFF: Staff[] = [
  { 
    id: '1', 
    name: 'Rahim (Senior)', 
    avatarUrl: 'https://picsum.photos/100/100?random=1', 
    role: 'Barber', 
    weeklyRevenue: 18500, 
    totalUniqueCustomers: 120, 
    returningCustomers: 85, 
    isClockedIn: true, 
    lastClockInTime: '09:00 AM',
    daysWorked: 5,
    phone: '01711000000',
    nidNumber: '1990269123456',
    address: 'Mirpur 10, Dhaka',
    emergencyContact: '01911000000',
    compensationModel: 'FIXED_COMMISSION', // Tiered Model
    paidAmount: 2000,
    salaryHistory: [
        { month: 'Jan 2026', earned: 22000, paid: 22000, status: 'PAID' },
        { month: 'Dec 2025', earned: 21500, paid: 21500, status: 'PAID' },
        { month: 'Nov 2025', earned: 18000, paid: 18000, status: 'PAID' },
    ]
  },
  { 
    id: '2', 
    name: 'Karim (Manager)', 
    avatarUrl: 'https://picsum.photos/100/100?random=2', 
    role: 'Manager', 
    weeklyRevenue: 6400, // Managers might sell less but have salary
    totalUniqueCustomers: 50, 
    returningCustomers: 45, 
    isClockedIn: true, 
    lastClockInTime: '09:15 AM',
    daysWorked: 6,
    phone: '01811000000',
    nidNumber: '1992269123456',
    address: 'Badda, Gulshan',
    compensationModel: 'SALARY_PLUS_COMMISSION',
    baseSalary: 12000,
    commissionRate: 0.10,
    paidAmount: 0,
    salaryHistory: [
        { month: 'Jan 2026', earned: 15500, paid: 15500, status: 'PAID' },
        { month: 'Dec 2025', earned: 16000, paid: 16000, status: 'PAID' },
    ]
  },
  { 
    id: '3', 
    name: 'Sujon (Daily)', 
    avatarUrl: 'https://picsum.photos/100/100?random=3', 
    role: 'Barber', 
    weeklyRevenue: 8100, 
    totalUniqueCustomers: 30, 
    returningCustomers: 5, 
    isClockedIn: false,
    daysWorked: 4,
    phone: '01611000000',
    compensationModel: 'DAILY_WAGE',
    dailyRate: 600,
    paidAmount: 1200, // Partially paid
    salaryHistory: [
        { month: 'Week 1 Feb', earned: 3600, paid: 3600, status: 'PAID' },
        { month: 'Week 4 Jan', earned: 3000, paid: 3000, status: 'PAID' },
    ]
  },
  { 
    id: '4', 
    name: 'Rifat (Trainee)', 
    avatarUrl: 'https://picsum.photos/100/100?random=4', 
    role: 'Trainee', 
    weeklyRevenue: 0, 
    totalUniqueCustomers: 0, 
    returningCustomers: 0, 
    isClockedIn: true,
    daysWorked: 6,
    phone: '01900000000',
    compensationModel: 'TRAINEE',
    foodAllowance: 2000,
    lodgingCost: 5000, // Internal cost
    paidAmount: 0,
    salaryHistory: [
        { month: 'Jan 2026', earned: 2000, paid: 2000, status: 'PAID' },
    ]
  },
];

const INITIAL_SERVICES: Service[] = [
  { id: 's1', name: 'Haircut', price: 200, icon: '✂️', consumables: [{ itemId: 'i1', amount: 0.1 }] }, 
  { id: 's2', name: 'Shave', price: 150, icon: '🪒', consumables: [{ itemId: 'i1', amount: 1 }, { itemId: 'i2', amount: 0.05 }] }, 
  { id: 's3', name: 'Head Wash', price: 100, icon: '🚿', consumables: [{ itemId: 'i3', amount: 0.02 }] }, 
  { id: 's4', name: 'Facial', price: 500, icon: '💆‍♂️', consumables: [{ itemId: 'i4', amount: 0.1 }] },
];

const INITIAL_INVENTORY: InventoryItem[] = [
  { id: 'i1', name: 'Razor Blades', unit: 'pcs', totalStock: 500, loggedConsumption: 42, yieldRatio: 1, costPerUnit: 5, lowStockThreshold: 50 },
  { id: 'i2', name: 'Aftershave Lotion', unit: 'bottle', totalStock: 10, loggedConsumption: 0.4, yieldRatio: 20, costPerUnit: 400, lowStockThreshold: 3 },
  { id: 'i3', name: 'Herbal Shampoo', unit: 'bottle', totalStock: 15, loggedConsumption: 2.1, yieldRatio: 50, costPerUnit: 350, lowStockThreshold: 5 },
  { id: 'i4', name: 'Gold Facial Kit', unit: 'kit', totalStock: 8, loggedConsumption: 0.5, yieldRatio: 10, costPerUnit: 1200, lowStockThreshold: 2 },
];

// INITIAL TRANSACTIONS (Populating log as per request)
const INITIAL_TRANSACTIONS: Transaction[] = [
    { id: 't1', staffId: '1', services: [{id:'s1', name:'Haircut', price:200}], timestamp: new Date(Date.now() - 10000000).toISOString(), amount: 200, originalAmount: 200, status: 'APPROVED', paymentMethod: 'CASH' },
    { id: 't2', staffId: '2', services: [{id:'s2', name:'Shave', price:150}], timestamp: new Date(Date.now() - 8000000).toISOString(), amount: 150, originalAmount: 150, status: 'APPROVED', paymentMethod: 'BKASH' },
    { id: 't3', staffId: '1', services: [{id:'s1', name:'Haircut', price:200}, {id:'s2', name:'Shave', price:150}], timestamp: new Date(Date.now() - 3600000).toISOString(), amount: 350, originalAmount: 350, status: 'PENDING', paymentMethod: 'CASH' },
    { id: 't4', staffId: '3', services: [{id:'s3', name:'Head Wash', price:100}], timestamp: new Date(Date.now() - 1800000).toISOString(), amount: 100, originalAmount: 100, status: 'PENDING', paymentMethod: 'CASH' },
];


export const useStore = create<StoreState>((set, get) => ({
  shopSettings: INITIAL_SETTINGS,
  staff: INITIAL_STAFF,
  services: INITIAL_SERVICES,
  transactions: INITIAL_TRANSACTIONS,
  inventory: INITIAL_INVENTORY,
  alerts: [],
  auth: {
    isAuthenticated: false,
    userRole: null,
    currentUser: null,
  },

  updateShopSettings: (settings) => set((state) => ({
    shopSettings: { ...state.shopSettings, ...settings }
  })),

  addTransaction: (transaction) => set((state) => {
    // Just add to list, do NOT update revenue/inventory until approved
    return { transactions: [transaction, ...state.transactions] };
  }),

  approveTransaction: (transactionId) => {
     // Re-using logic for single approval
     get().approveTransactions([transactionId]);
  },

  approveTransactions: (transactionIds) => {
    set((state) => {
      // 1. Identify valid PENDING transactions
      const targetTxs = state.transactions.filter(t => transactionIds.includes(t.id) && t.status === 'PENDING');
      
      if (targetTxs.length === 0) return {};

      // 2. Create New Transactions Array (Immutable Update)
      const newTransactions = state.transactions.map(t => {
        if (transactionIds.includes(t.id) && t.status === 'PENDING') {
          return { ...t, status: 'APPROVED' as TransactionStatus };
        }
        return t;
      });

      // 3. Calculate Effects on Staff and Inventory
      let newStaff = [...state.staff];
      let newInventory = [...state.inventory];

      targetTxs.forEach(tx => {
        // Update Staff Revenue
        const staffIndex = newStaff.findIndex(s => s.id === tx.staffId);
        if (staffIndex !== -1) {
          const updatedStaff = { ...newStaff[staffIndex] };
          updatedStaff.weeklyRevenue += tx.amount;
          newStaff[staffIndex] = updatedStaff;
        }

        // Update Inventory Consumption
        tx.services.forEach(purchasedService => {
          const serviceDef = state.services.find(s => s.id === purchasedService.id);
          if (serviceDef && serviceDef.consumables) {
            serviceDef.consumables.forEach(c => {
              const invIndex = newInventory.findIndex(inv => inv.id === c.itemId);
              if (invIndex !== -1) {
                const updatedItem = { ...newInventory[invIndex] };
                updatedItem.loggedConsumption += c.amount;
                newInventory[invIndex] = updatedItem;
              }
            });
          }
        });
      });

      return {
        transactions: newTransactions,
        staff: newStaff,
        inventory: newInventory
      };
    });
  },

  rejectTransaction: (transactionId) => set((state) => ({
    transactions: state.transactions.map(t => 
      t.id === transactionId ? { ...t, status: 'REJECTED' } : t
    )
  })),

  deleteTransaction: (transactionId) => set((state) => ({
    transactions: state.transactions.filter(t => t.id !== transactionId)
  })),

  deleteTransactions: (transactionIds) => set((state) => ({
    transactions: state.transactions.filter(t => !transactionIds.includes(t.id))
  })),
  
  updateTransaction: (transactionId, updates) => set((state) => {
    const updatedTransactions = state.transactions.map(t => 
        t.id === transactionId ? { ...t, ...updates } : t
    );

    // Naive Recalculation of Staff Revenue to keep consistent
    const newStaff = state.staff.map(s => {
        const revenue = updatedTransactions
            .filter(t => t.staffId === s.id && t.status === 'APPROVED')
            .reduce((acc, t) => acc + t.amount, 0);
        return { ...s, weeklyRevenue: revenue };
    });

    return { transactions: updatedTransactions, staff: newStaff };
  }),

  updateInventory: (itemId, amountUsed) => set((state) => ({
    inventory: state.inventory.map(i => i.id === itemId ? { ...i, loggedConsumption: i.loggedConsumption + amountUsed } : i)
  })),

  clockInStaff: (staffId) => set((state) => ({
    staff: state.staff.map(s => s.id === staffId ? { ...s, isClockedIn: true, lastClockInTime: new Date().toLocaleTimeString() } : s)
  })),

  clockOutStaff: (staffId) => set((state) => ({
    staff: state.staff.map(s => s.id === staffId ? { ...s, isClockedIn: false } : s)
  })),

  runPilferageCheck: (itemId, physicalCount) => set((state) => {
    const item = state.inventory.find(i => i.id === itemId);
    if (!item) return {};

    // Analyze based on the Physical Count (Shelf Count), not input Usage
    const analysis = analyzePilferage(item, physicalCount);
    
    if (analysis.isSuspicious) {
      const newAlert: PilferageAlert = {
        id: Date.now().toString(),
        itemId: item.id,
        itemName: item.name,
        expectedUsage: analysis.expected,
        actualUsage: analysis.actual,
        discrepancy: analysis.discrepancy,
        severity: analysis.severity,
        timestamp: new Date().toISOString(),
      };
      return { alerts: [newAlert, ...state.alerts] };
    }
    return {};
  }),

  addService: (service) => set((state) => ({
    services: [...state.services, service]
  })),

  deleteService: (id) => set((state) => ({
    services: state.services.filter(s => s.id !== id)
  })),

  addStaff: (newStaff) => set((state) => ({
    staff: [...state.staff, newStaff]
  })),

  deleteStaff: (id) => set((state) => ({
    staff: state.staff.filter(s => s.id !== id)
  })),

  updateStaff: (id, updates) => set((state) => ({
    staff: state.staff.map(s => s.id === id ? { ...s, ...updates } : s)
  })),

  payStaff: (id, amount) => set((state) => ({
    staff: state.staff.map(s => s.id === id ? { ...s, paidAmount: (s.paidAmount || 0) + amount } : s)
  })),

  addInventoryItem: (item) => set((state) => ({
    inventory: [...state.inventory, item]
  })),

  updateInventoryItem: (id, updates) => set((state) => ({
    inventory: state.inventory.map(i => i.id === id ? { ...i, ...updates } : i)
  })),

  deleteInventoryItem: (id) => set((state) => ({
    inventory: state.inventory.filter(i => i.id !== id)
  })),

  restockItem: (id, amount) => set((state) => ({
    inventory: state.inventory.map(i => i.id === id ? { ...i, totalStock: i.totalStock + amount } : i)
  })),

  login: (role, identifier) => {
    const state = get();
    if (role === 'OWNER') {
      // Mock validation for owner
      if (identifier.toLowerCase() === 'admin' || identifier.includes('@')) {
        set({ auth: { isAuthenticated: true, userRole: 'OWNER', currentUser: null } });
        return true;
      }
    } else {
      // Validate against staff collection
      const staffMember = state.staff.find(s => s.phone === identifier || s.email === identifier);
      if (staffMember) {
        set({ auth: { isAuthenticated: true, userRole: 'STAFF', currentUser: staffMember } });
        // Auto clock-in logic could go here if requested, but better handled by hazira logic
        return true;
      }
    }
    return false;
  },

  logout: () => set({ auth: { isAuthenticated: false, userRole: null, currentUser: null } }),

}));
