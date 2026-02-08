export default function contact() {
    return (
      <main className="max-w-4xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-semibold mb-6">Contact Us</h1>
  
        <p className="text-gray-600 mb-8">
          Have a question or feedback? We’d love to hear from you.
        </p>
  
        <form className="space-y-4">
          <input className="w-full border px-4 py-2 rounded-md" placeholder="Name" />
          <input className="w-full border px-4 py-2 rounded-md" placeholder="Email" />
          <textarea
            className="w-full border px-4 py-2 rounded-md"
            placeholder="Message"
            rows={4}
          />
          <button className="bg-black text-white px-6 py-2 rounded-md">
            Submit
          </button>
        </form>
      </main>
    );
  }
  