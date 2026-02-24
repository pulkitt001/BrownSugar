
import { createClient } from '@supabase/supabase-js';

const url = "https://jweurbexkqithdczftuz.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg";

const supabase = createClient(url, key);

async function checkProfiles() {
    console.log("Checking profiles visibility...");

    // 1. Count
    const { count, error: countError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

    if (countError) {
        console.error("Error counting profiles:", countError);
    } else {
        console.log(`Total profiles visible to anon client: ${count}`);
    }

    // 2. Data
    const { data, error: dataError } = await supabase
        .from('profiles')
        .select('id, email, full_name, role')
        .limit(5);

    if (dataError) {
        console.error("Error fetching profiles data:", dataError);
    } else {
        console.log("Profiles data sample:", data);
    }
}

checkProfiles();
