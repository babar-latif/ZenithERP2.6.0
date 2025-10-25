import { StaffMember, Project, TimesheetEntry, Advance } from '../types';

/**
 * Calculates payroll details for a single staff member over a given period.
 *
 * PERFORMANCE NOTE: This function performs calculations on the client-side.
 * While suitable for small to medium datasets, for enterprise-scale applications
 * with thousands of timesheet entries, these calculations should be offloaded
 * to the database backend (e.g., as a PostgreSQL function) to prevent UI blocking
 * and ensure scalability.
 */
export const calculatePayroll = (
    staffMember: StaffMember,
    project: Project,
    allTimesheets: TimesheetEntry[],
    allAdvances: Advance[],
    startDate: string,
    endDate: string
) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const relevantTimesheets = allTimesheets.filter(t => {
        const tDate = new Date(t.date);
        return t.staffId === staffMember.id &&
               tDate >= start && tDate <= end;
    });

    const relevantAdvances = allAdvances.filter(a => {
        const aDate = new Date(a.date);
        return a.staffId === staffMember.id &&
               aDate >= start && aDate <= end;
    });

    let totalHours = 0;
    let standardHours = 0;

    const [workStart, workEnd] = (project.workingHours || '09:00-17:00').split('-').map(time => {
        const [h, m] = time.split(':').map(Number);
        return h + m / 60;
    });

    let standardWorkHoursPerDay;
    if (workEnd <= workStart) { // Handles overnight shifts
        standardWorkHoursPerDay = (24 - workStart) + workEnd;
    } else {
        standardWorkHoursPerDay = workEnd - workStart;
    }
    
    // Assuming a 1-hour lunch break for shifts longer than 5 hours
    if (standardWorkHoursPerDay > 5) {
        standardWorkHoursPerDay -= 1;
    }
    
    standardWorkHoursPerDay = Math.max(0, standardWorkHoursPerDay);

    relevantTimesheets.forEach(entry => {
        if (entry.checkInTime && entry.checkOutTime) {
            const checkIn = new Date(entry.checkInTime).getTime();
            const checkOut = new Date(entry.checkOutTime).getTime();
            const hoursWorked = (checkOut - checkIn) / (1000 * 60 * 60);
            totalHours += hoursWorked;
            standardHours += standardWorkHoursPerDay;
        }
    });

    const overtimeHours = project.allowOvertime ? Math.max(0, totalHours - standardHours) : 0;
    const regularHours = totalHours - overtimeHours;

    let grossPay = 0;
    if (staffMember.wageType === 'Hourly') {
        const regularPay = regularHours * (staffMember.wageRate || 0);
        const overtimePay = overtimeHours * (staffMember.overtimeRate || staffMember.wageRate || 0);
        grossPay = regularPay + overtimePay;
    } else if (staffMember.wageType === 'Monthly') {
        // This is a simplified calculation for monthly salary within a date range
        const daysInMonth = 30; // Approximation
        const periodDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24) + 1;
        grossPay = ((staffMember.wageRate || 0) / daysInMonth) * periodDays;
    } else if (staffMember.wageType === 'Contract') {
        // For contract workers, pay is a fixed amount for the period, regardless of hours.
        // Hours are tracked for record-keeping but don't influence pay.
        grossPay = staffMember.contractAmount || 0;
    }


    const deductions = relevantAdvances.reduce((sum, advance) => sum + advance.amount, 0);
    const netPay = grossPay - deductions;

    return {
        totalHours,
        overtimeHours,
        grossPay,
        deductions,
        netPay,
    };
};