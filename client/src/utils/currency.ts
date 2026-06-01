/**
 * Formats a number as a currency string (INR).
 * Handles floating point precision issues by rounding to 2 decimal places before formatting.
 * 
 * @param amount - The amount to format (number or string)
 * @returns The formatted currency string (e.g., "1,234.56")
 */
export const formatCurrency = (amount: number | string | undefined | null): string => {
    if (amount === undefined || amount === null || amount === '') {
        return '0.00';
    }

    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

    if (isNaN(numAmount)) {
        return '0.00';
    }

    // Fix floating point precision issues (e.g., 54999.999999 -> 55000)
    // We multiply by 100, round to nearest integer, then divide by 100
    const roundedAmount = Math.round(numAmount * 100) / 100;

    return roundedAmount.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};
