import { notFound } from 'next/navigation';
import AdminShell from './AdminShell';
import { verifyAdminSession } from '@/lib/admin-auth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const admin = await verifyAdminSession();

    if (!admin) {
        notFound();
    }

    return <AdminShell>{children}</AdminShell>;
}
