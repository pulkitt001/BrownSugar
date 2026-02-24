
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://jweurbexkqithdczftuz.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg";

const supabase = createClient(url, key);

async function checkProducts() {
    console.log("Testing connection to Supabase Products...");

    try {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .limit(5);

        if (error) {
            console.error("❌ Error fetching products:", error);
        } else {
            console.log(`✅ Success! Found ${data.length} products.`);
            if (data.length > 0) {
                console.log("Sample product:", JSON.stringify(data[0], null, 2));
            }
        }
    } catch (err) {
        console.error("❌ Unexpected error:", err);
    }
}

checkProducts();
