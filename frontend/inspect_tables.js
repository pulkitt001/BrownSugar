import { createClient } from '@supabase/supabase-js';

const url = "https://jweurbexkqithdczftuz.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg";

const supabase = createClient(url, key);

async function checkTable(tableName) {
    const { data, error } = await supabase.from(tableName).select('*').limit(1);
    console.log(`Table '${tableName}':`, error ? error.message : `Exists (${data.length} rows)`);
    if (!error && data.length > 0) console.log(Object.keys(data[0]));
}

async function main() {
    await checkTable('profiles');
    await checkTable('products');
    await checkTable('hero_slides');
    await checkTable('orders');
}

main();
