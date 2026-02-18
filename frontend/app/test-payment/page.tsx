'use client';

import RazorpayPayment from '@/components/RazorpayPayment';

export default function TestPaymentPage() {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
            <h1 className="text-2xl font-bold mb-4">Test Razorpay Payment</h1>
            <div className="p-6 bg-white rounded shadow-md">
                <p className="mb-4">Amount: ₹500</p>
                <RazorpayPayment amount={500} />
            </div>
        </div>
    );
}
