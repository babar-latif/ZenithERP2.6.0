import { Part } from '@google/genai';

export const fileToGenerativePart = (file: File): Promise<Part> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = reader.result as string;
            const mimeType = result.split(';')[0].split(':')[1];
            const data = result.split(',')[1];
            resolve({ inlineData: { mimeType, data } });
        };
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
    });
};
