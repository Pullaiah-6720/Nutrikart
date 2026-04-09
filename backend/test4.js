const db = require('./src/config/db'); async function t() { const o = await db.from('users').select('*').single(); console.log(o); } t();
