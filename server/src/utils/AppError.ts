export class AppError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}

export const assert = (condition: unknown, message: string, statusCode = 400) => {
    if (!condition) {
        throw new AppError(message, statusCode);
    }
};

