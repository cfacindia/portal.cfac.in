const mysql = require('mysql2');
const path = require('path');
require('dotenv').config({ path: 'c:/Users/INTEL/Desktop/cfac_erp_backend/.env' });
const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME
});

const t1 = Date.now();
conn.query(`
  SELECT s.id, s.name FROM students s 
  WHERE s.enrollment_status = 'Active'
  AND (s.is_examee = 1 OR s.is_examee = true)
  AND (s.session_name = '2026' OR s.session_name IS NULL OR s.session_name = '')
  AND NOT EXISTS (
      SELECT 1 FROM student_session_history ssh 
      WHERE ssh.student_id = s.id AND ssh.session_name = '2027' AND ssh.promotion_status IN ('Promoted', 'Graduated')
  )
  AND s.school_code = 'AKN-101'
`, (err, rows) => {
  console.log("NOT EXISTS query took:", Date.now() - t1, "ms. Rows:", rows?.length);
  conn.end();
});
