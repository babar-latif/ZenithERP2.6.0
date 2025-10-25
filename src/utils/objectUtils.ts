// src/utils/objectUtils.ts

/**
 * Converts an object with snake_case keys to camelCase keys.
 * This is useful for transforming data from a database (which often uses snake_case)
 * to a format more conventional for JavaScript/TypeScript.
 * @param obj The object or array of objects to convert.
 * @returns A new object or array with camelCase keys.
 */
export const snakeToCamel = (obj: any): any => {
    if (Array.isArray(obj)) {
        return obj.map(v => snakeToCamel(v));
    } else if (obj !== null && typeof obj === 'object') {
        return Object.keys(obj).reduce((acc, key) => {
            const camelKey = key.replace(/_([a-z])/g, g => g[1].toUpperCase());
            acc[camelKey] = snakeToCamel(obj[key]);
            return acc;
        }, {} as any);
    }
    return obj;
};
