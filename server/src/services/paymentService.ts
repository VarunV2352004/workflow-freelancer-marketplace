import { TransactionStatus, TransactionType } from '@prisma/client';
import prisma from '../config/db';

interface RecordTransactionInput {
    userId: string;
    amount: number;
    type: TransactionType;
    status?: TransactionStatus;
    milestoneId?: string;
    projectId?: string;
    reference?: string | null;
}

export const recordTransaction = async ({
    userId,
    amount,
    type,
    status = TransactionStatus.COMPLETED,
    milestoneId,
    projectId,
    reference,
}: RecordTransactionInput) => {
    return prisma.transaction.create({
        data: {
            userId,
            amount,
            type,
            status,
            milestoneId,
            projectId,
            reference: reference || undefined,
        },
    });
};

