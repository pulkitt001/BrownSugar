
import { createClient } from '@supabase/supabase-js';

const url = "https://jweurbexkqithdczftuz.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg";

const supabase = createClient(url, key);

async function checkColumns() {
    console.log('Querying information_schema for orders table columns...');

    // Attempt to query information_schema directly via stored procedure or RPC if direct access is blocked.
    // However, direct SELECT on information_schema from client might be restricted.
    // Instead, let's try a direct INSERT test which will fail with a specific error if column missing.

    // Plan B: Use RPC if available, or just try to select the column again but log the FULL error object.

    console.log("Attempt 1: Select 'items' column...");
    const { data, error } = await supabase.from('orders').select('items').limit(1);

    if (error) {
        console.error("SELECT ERROR:", JSON.stringify(error, null, 2));
        if (error.code === 'PGRST301' || error.message.includes('column') || error.message.includes('does not exist')) {
            console.log("CONCLUSION: 'items' column definitively MISSING or NOT ACCESSIBLE (RLS).");
        }
    } else {
        console.log("SELECT SUCCESS! 'items' column exists. Data:", data);
    }

    // Attempt 2: Check for RLS
    // If we can't select, maybe RLS is blocking.
    // We can't easily check RLS definitions from client without admin rights.
}

checkColumns();
