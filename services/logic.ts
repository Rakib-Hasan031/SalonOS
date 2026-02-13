
import { InventoryItem, Staff } from "../types";
import { COMMISSION_TIERS } from "../constants";

// Module C: Pilferage Probability Algorithm
export const analyzePilferage = (
  item: InventoryItem,
  physicalCount: number
): { isSuspicious: boolean; expected: number; actual: number; discrepancy: number; severity: 'LOW' | 'MEDIUM' | 'HIGH' } => {
  
  // 1. How much the system thinks we used
  const systemLoggedUsage = item.loggedConsumption;
  
  // 2. How much we ACTUALLY used based on the physical count
  // Actual Usage = Total Initial Stock - What is currently on the shelf
  const actualUsage = item.totalStock - physicalCount;

  // If actual usage is negative, it means we have MORE stock than total (Restock needed or data error), ignoring for theft check
  if (actualUsage < 0) {
      return { isSuspicious: false, expected: systemLoggedUsage, actual: actualUsage, discrepancy: 0, severity: 'LOW' };
  }

  // 3. Define Threshold (Allow 10% buffer for wastage/spillage before flagging theft)
  const buffer = Math.max(0.5, systemLoggedUsage * 0.1); // Minimum 0.5 unit buffer
  const threshold = systemLoggedUsage + buffer;

  const isSuspicious = actualUsage > threshold;
  const discrepancy = actualUsage - systemLoggedUsage;
  
  let severity: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  
  if (isSuspicious) {
    if (discrepancy > systemLoggedUsage * 0.5) severity = 'HIGH'; // >50% more used than logged
    else if (discrepancy > systemLoggedUsage * 0.2) severity = 'MEDIUM'; // >20% more used
  }

  return { isSuspicious, expected: systemLoggedUsage, actual: actualUsage, discrepancy, severity };
};

// --- COMPENSATION LOGIC ENGINE ---

export interface PayrollResult {
  totalEarnings: number;
  breakdown: string; // Description of how it was calculated
  progressPercent: number; // For progress bar (Gamification)
  nextMilestone?: string;
}

export const calculatePayroll = (staff: Staff): PayrollResult => {
  switch (staff.compensationModel) {
    case 'FIXED_COMMISSION': {
      // Logic: Tiered Commission based on Revenue
      let rate = 0.25;
      let breakdown = "Tier 1 (25%)";
      let progress = 0;
      let milestone = "";

      if (staff.weeklyRevenue < 10000) {
        rate = 0.25;
        progress = (staff.weeklyRevenue / 10000) * 100;
        milestone = `Earn ${10000 - staff.weeklyRevenue} more for 30%`;
      } else if (staff.weeklyRevenue < 20000) {
        rate = 0.30;
        breakdown = "Tier 2 (30%)";
        progress = ((staff.weeklyRevenue - 10000) / 10000) * 100;
        milestone = `Earn ${20000 - staff.weeklyRevenue} more for 35%`;
      } else {
        rate = 0.35;
        breakdown = "Top Tier (35%)";
        progress = 100;
        milestone = "Max Tier Reached! 🚀";
      }
      
      return {
        totalEarnings: staff.weeklyRevenue * rate,
        breakdown: `${breakdown} of ${staff.weeklyRevenue}`,
        progressPercent: progress,
        nextMilestone: milestone
      };
    }

    case 'SALARY_PLUS_COMMISSION': {
      // Logic: Base Salary + % of Sales
      const base = staff.baseSalary || 0;
      const commRate = staff.commissionRate || 0.10; // Default 10%
      const commAmount = staff.weeklyRevenue * commRate;
      
      // Progress bar tracks sales target (Mock target: 15k sales to "justify" salary)
      const target = 15000;
      const progress = Math.min((staff.weeklyRevenue / target) * 100, 100);

      return {
        totalEarnings: base + commAmount,
        breakdown: `Salary (${base}) + Comm (${commAmount.toFixed(0)})`,
        progressPercent: progress,
        nextMilestone: staff.weeklyRevenue < target ? "Sales Target: 15k" : "Target Met"
      };
    }

    case 'DAILY_WAGE': {
      // Logic: Daily Rate * Days Worked
      const rate = staff.dailyRate || 500;
      const days = staff.daysWorked || 0;
      const total = rate * days;
      
      // Progress tracks a 6-day work week
      return {
        totalEarnings: total,
        breakdown: `${days} days @ ${rate}/day`,
        progressPercent: (days / 6) * 100,
        nextMilestone: "Weekly Goal: 6 Days"
      };
    }

    case 'TRAINEE': {
      // Logic: Fixed Food/Lodging Allowance (Non-monetary benefit tracking)
      const food = staff.foodAllowance || 0;
      // Lodging is a cost to company, but not "Earnings" in cash usually, 
      // but for "Cost to Company" analysis we might count it. 
      // For Staff Payout view, usually just Food Allowance is given as cash/coupon.
      
      return {
        totalEarnings: food,
        breakdown: `Food Allowance`,
        progressPercent: 100, // Trainees don't strictly have revenue targets
        nextMilestone: "Complete Training Module"
      };
    }

    default:
      return { totalEarnings: 0, breakdown: "N/A", progressPercent: 0 };
  }
};

// --- GAMIFICATION LOGIC ---

export const getStaffBadges = (staff: Staff): string[] => {
  const badges: string[] = [];

  // "Upsell King": High Revenue (Mock threshold > 15k)
  if (staff.weeklyRevenue > 15000) {
    badges.push("Upsell King 👑");
  }

  // "Client Magnet": High Retention (> 60%)
  if (staff.totalUniqueCustomers > 10) {
    const retention = (staff.returningCustomers / staff.totalUniqueCustomers) * 100;
    if (retention > 60) {
      badges.push("Client Magnet 🧲");
    }
  }

  // "Punctuality Pro": Mock logic based on clock-in
  if (staff.isClockedIn) {
    // In a real app, check if average clock-in is before 9 AM
    badges.push("Punctuality Pro ⏰");
  }

  return badges;
};


// Module E: Staff-Specific Retention Engine
// Formula: (Returning Customers / Total Unique Customers) * 100
export const calculateRetention = (staff: Staff): number => {
  if (staff.totalUniqueCustomers === 0) return 0;
  return (staff.returningCustomers / staff.totalUniqueCustomers) * 100;
};

// Distance calculation
export const getDistanceFromLatLonInMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
};
