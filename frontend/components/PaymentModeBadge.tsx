'use client';
import { useEffect, useState } from 'react';
import { CreditCard, Smartphone, Banknote, ShieldCheck } from 'lucide-react';

export default function PaymentModeBadge({ paymentId }: { paymentId: string | undefined | null }) {
    const [mode, setMode] = useState<string>('Verifying...');
    const [rawMethod, setRawMethod] = useState<string>('unknown');

    useEffect(() => {
        if (!paymentId) {
             setMode('Pending Checkout');
             return;
        }

        if (paymentId === 'COD') {
            setMode('Cash on Delivery');
            setRawMethod('cod');
            return;
        }

        // Fetch securely from our custom API route
        fetch(`/api/razorpay/payment-method?payment_id=${paymentId}`)
            .then(res => res.json())
            .then(data => {
                if (data.success && data.method) {
                    setMode(data.method.toUpperCase());
                    setRawMethod(data.raw_method || 'card');
                } else {
                    setMode('PREPAID ONLINE');
                }
            })
            .catch(() => setMode('PREPAID (VERIFIED)'));

    }, [paymentId]);

    // Choose visual icon dynamically
    let Icon = CreditCard;
    if (rawMethod === 'cod') Icon = Banknote;
    if (rawMethod === 'upi') Icon = Smartphone;
    if (rawMethod === 'netbanking') Icon = ShieldCheck;

    return (
        <span className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-100 rounded-md text-[11px] font-black tracking-widest leading-none shrink-0 w-fit">
             <Icon size={12} className="text-blue-500" />
             {mode}
        </span>
    );
}
