
import { createClient } from '@supabase/supabase-js';

const url = "https://jweurbexkqithdczftuz.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg";

const supabase = createClient(url, key);

async function checkProfilesSchema() {
    console.log("Fetching one profile to check columns...");

    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .limit(1);

    if (error) {
        console.error("Error fetching profile:", error);
    } else if (data && data.length > 0) {
        console.log("Profile columns found:", Object.keys(data[0]));
    } else {
        console.log("No profiles found to check columns.");
    }
}

checkProfilesSchema();
