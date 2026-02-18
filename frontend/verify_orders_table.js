import { createClient } from '@supabase/supabase-js';

const url = 'https://jweurbexkqithdczftuz.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg';

const supabase = createClient(url, key);

async function check() {
    console.log('Checking orders table...');
    const { data, error } = await supabase.from('orders').select('*').limit(1);
    if (error) {
        console.log('Error accessing orders table:', error.message);
    } else {
        console.log('Orders table exists. Found rows:', data?.length);
    }
}

check();
