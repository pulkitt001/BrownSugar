export default function TrackOrderPage() {
    return (
      <main className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-semibold mb-6">Track Your Order</h1>
  
        <p className="text-gray-600 mb-6">
          Enter your order ID to track your shipment.
        </p>
  
        <input
          type="text"
          placeholder="Order ID"
          className="w-full border px-4 py-2 rounded-md"
        />
      </main>
    );
  }
  