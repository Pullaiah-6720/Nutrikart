const https = require('https');
require('dotenv').config();

const url = new URL(process.env.SUPABASE_URL);
const projectRef = url.hostname.split('.')[0];

const sql = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
-- Request PostgREST to reload its schema cache
NOTIFY pgrst, 'reload schema';
`;

const body = JSON.stringify({ query: sql });

const options = {
    hostname: `${projectRef}.supabase.co`,
    path: '/rest/v1/rpc/exec_sql',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'apikey': process.env.SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_KEY}`,
        'Content-Length': Buffer.byteLength(body)
    }
};

const req = https.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        console.log('STATUS:', res.statusCode);
        console.log('RESPONSE:', data);
        if (res.statusCode === 200 || res.statusCode === 204) {
            console.log('\n✅ Migration successful! users.address column added.');
        } else {
            console.log('\n❌ Could not run via RPC. Please run the following SQL manually in Supabase SQL Editor:');
            console.log('--------------------------------------------------');
            console.log(sql);
            console.log('--------------------------------------------------');
        }
    });
});

req.on('error', (e) => {
    console.error('Request failed:', e.message);
    console.log('\nPlease run the following SQL manually in Supabase SQL Editor:');
    console.log(sql);
});

req.write(body);
req.end();
