// src/utils/dateCalculations.ts

/**
 * Calculates the end date based on a start date and duration.
 * Can calculate based on working days (Mon-Sat) or calendar days.
 * @param startDateStr - The start date in 'YYYY-MM-DD' format.
 * @param duration - The duration in days.
 * @param calculationMethod - How to calculate the schedule. Defaults to 'Working Days'.
 * @param nonWorkingDays - An array of 'YYYY-MM-DD' strings for custom holidays.
 * @returns The calculated end date in 'YYYY-MM-DD' format.
 */
export const calculateBusinessEndDate = (
    startDateStr: string,
    duration: number,
    calculationMethod: 'Working Days' | 'Calendar Days' = 'Working Days',
    nonWorkingDays: string[] = []
): string => {
    if (!startDateStr || !duration || duration < 1) return startDateStr;

    let currentDate = new Date(startDateStr);
    currentDate.setUTCHours(12, 0, 0, 0); // Use noon to avoid timezone boundary issues

    if (calculationMethod === 'Calendar Days') {
        // Simple date addition for calendar days
        currentDate.setUTCDate(currentDate.getUTCDate() + duration - 1);
        return currentDate.toISOString().split('T')[0];
    }
    
    // 'Working Days' logic (6-day week, Sunday is non-working)
    const nonWorkingSet = new Set(nonWorkingDays);
    let workingDaysCounted = 0;
    
    while (workingDaysCounted < duration) {
        const dayOfWeek = currentDate.getUTCDay(); // 0 = Sunday
        const isSunday = dayOfWeek === 0;
        const currentDateISO = currentDate.toISOString().split('T')[0];
        const isHoliday = nonWorkingSet.has(currentDateISO);
        
        if (!isSunday && !isHoliday) {
            workingDaysCounted++;
        }
        
        if (workingDaysCounted < duration) {
            currentDate.setUTCDate(currentDate.getUTCDate() + 1);
        }
    }

    return currentDate.toISOString().split('T')[0];
};

/**
 * Calculates the duration between two dates.
 * Can calculate based on working days (Mon-Sat) or calendar days.
 * @param startDateStr - The start date in 'YYYY-MM-DD' format.
 * @param endDateStr - The end date in 'YYYY-MM-DD' format.
 * @param calculationMethod - How to calculate the schedule. Defaults to 'Working Days'.
 * @param nonWorkingDays - An array of 'YYYY-MM-DD' strings for custom holidays.
 * @returns The duration in days.
 */
export const calculateBusinessDuration = (
    startDateStr: string,
    endDateStr: string,
    calculationMethod: 'Working Days' | 'Calendar Days' = 'Working Days',
    nonWorkingDays: string[] = []
): number => {
    if (!startDateStr || !endDateStr) return 1;

    let currentDate = new Date(startDateStr);
    currentDate.setUTCHours(12, 0, 0, 0);
    const endDate = new Date(endDateStr);
    endDate.setUTCHours(12, 0, 0, 0);

    if (currentDate > endDate) return 1;
    
    if (calculationMethod === 'Calendar Days') {
        const diffTime = endDate.getTime() - currentDate.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return Math.max(1, diffDays);
    }

    const nonWorkingSet = new Set(nonWorkingDays);
    let workingDays = 0;
    while (currentDate <= endDate) {
        const dayOfWeek = currentDate.getUTCDay(); // 0 = Sunday
        const isSunday = dayOfWeek === 0;
        const isoDate = currentDate.toISOString().split('T')[0];

        if (!isSunday && !nonWorkingSet.has(isoDate)) {
            workingDays++;
        }
        currentDate.setUTCDate(currentDate.getUTCDate() + 1);
    }
    return Math.max(1, workingDays);
};