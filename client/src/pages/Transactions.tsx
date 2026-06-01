import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { DollarSign, Calendar, FileText, CheckCircle, XCircle, Clock } from 'lucide-react';
import api from '../api/axios';
import { BackButton } from '../components/BackButton';
import { TableSkeleton } from '../components/Skeleton';
import { formatCurrency } from '../utils/currency';

interface Transaction {
    id: string;
    amount: string;
    type: 'ESCROW_FUND' | 'RELEASE' | 'REFUND' | 'PAYMENT';
    status: 'PENDING' | 'COMPLETED' | 'FAILED';
    reference?: string;
    createdAt: string;
}

const Transactions = () => {
    const { data: transactions, isLoading } = useQuery({
        queryKey: ['transactions'],
        queryFn: async () => {
            const { data } = await api.get('/payments');
            return data as Transaction[];
        },
    });

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'RELEASE':
                return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
            case 'ESCROW_FUND':
                return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
            case 'REFUND':
                return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
            default:
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'COMPLETED':
                return <CheckCircle className="w-4 h-4" />;
            case 'FAILED':
                return <XCircle className="w-4 h-4" />;
            default:
                return <Clock className="w-4 h-4" />;
        }
    };

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.05
            }
        }
    };

    const item = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="mb-4">
                <BackButton />
            </div>

            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="card p-8"
            >
                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-primary/10 dark:bg-primary/20 rounded-xl">
                        <DollarSign className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Transaction History</h1>
                        <p className="text-muted-foreground mt-1">View all your payment transactions</p>
                    </div>
                </div>

                {isLoading ? (
                    <TableSkeleton rows={5} />
                ) : transactions?.length === 0 ? (
                    <div className="text-center py-16">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-muted rounded-full mb-4">
                            <FileText className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <p className="text-muted-foreground text-lg">No transactions found.</p>
                        <p className="text-muted-foreground text-sm mt-2">Your payment history will appear here</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-border">
                            <thead>
                                <tr className="bg-muted/50">
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="w-4 h-4" />
                                            Date
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                                        Type
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                                        Description
                                    </th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-foreground uppercase tracking-wider">
                                        <div className="flex items-center justify-end gap-2">
                                            <DollarSign className="w-4 h-4" />
                                            Amount (₹)
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold text-foreground uppercase tracking-wider">
                                        Status
                                    </th>
                                </tr>
                            </thead>
                            <motion.tbody
                                variants={container}
                                initial="hidden"
                                animate="show"
                                className="divide-y divide-border"
                            >
                                {transactions?.map((tx) => (
                                    <motion.tr
                                        key={tx.id}
                                        variants={item}
                                        className="hover:bg-muted/30 transition-colors"
                                    >
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                                            {new Date(tx.createdAt).toLocaleDateString('en-US', {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric'
                                            })}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`badge ${getTypeColor(tx.type)}`}>
                                                {tx.type.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-foreground">
                                            {tx.reference || '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-foreground">
                                            ₹{formatCurrency(tx.amount)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <span
                                                className={`inline-flex items-center gap-1.5 badge ${tx.status === 'COMPLETED'
                                                    ? 'badge-success'
                                                    : tx.status === 'FAILED'
                                                        ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                                                    }`}
                                            >
                                                {getStatusIcon(tx.status)}
                                                {tx.status}
                                            </span>
                                        </td>
                                    </motion.tr>
                                ))}
                            </motion.tbody>
                        </table>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export default Transactions;
