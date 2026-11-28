const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

const server = http.createServer((req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Parse URL
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = decodeURIComponent(parsedUrl.pathname);

  if (pathname === '/') {
    pathname = '/index.html';
  }

  // API Endpoint: POST /api/verify
  if (req.method === 'POST' && pathname === '/api/verify') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const { input_type, input_data } = payload;
        
        // Load default mock DB
        const records = [
          { certificate_id: "CERT-PY-2026-9042", recipient_name: "John Doe", course: "Python Pro Mastery & Distributed Systems", issued_date: "2024-10-15", expiry_date: "2026-10-31", issuer: "MIT Center for Computing & AI", status: "Active" },
          { certificate_id: "CERT-CYBER-8821", recipient_name: "Sarah Connor", course: "Advanced Cloud Security & Zero Trust Architecture", issued_date: "2024-05-10", expiry_date: "2027-05-10", issuer: "Stanford Cybersecurity Institute", status: "Active" },
          { certificate_id: "CERT-TAMPER-7723", recipient_name: "Bob Smith", course: "Enterprise Blockchain & Smart Contract Audit", issued_date: "2025-01-20", expiry_date: "2028-01-20", issuer: "Decentralized Trust Consortium", status: "Active" },
          { certificate_id: "CERT-EXP-5541", recipient_name: "Michael Chang", course: "Machine Learning Specialization", issued_date: "2008-06-01", expiry_date: "2010-06-01", issuer: "Deep Learning Academy", status: "Active" },
          { certificate_id: "CERT-REV-3391", recipient_name: "Alex Mercer", course: "Certified Ethical Hacker v12", issued_date: "2024-02-14", expiry_date: "2027-02-14", issuer: "Global Cyber Defense Alliance", status: "Revoked" },
          { certificate_id: "4035680H12", recipient_name: "KANIK KANIK", course: "Advanced Cpp Training", issued_date: "2025-10-15", expiry_date: "2028-10-15", issuer: "IIT Bombay & EduPyramids (Spoken Tutorial)", status: "Active" }
        ];

        let certId = input_data ? String(input_data).trim().toUpperCase() : null;
        if (!certId) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: "INVALID", certificate_id: null, message: "Invalid Certificate ID: Input is empty." }, null, 2));
          return;
        }

        const record = records.find(r => r.certificate_id.toUpperCase() === certId);
        if (!record) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: "INVALID", certificate_id: certId, message: `Invalid Certificate ID: No record found matching ID '${certId}'` }, null, 2));
          return;
        }

        if (record.status === 'Revoked') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: "REVOKED", certificate_id: certId, message: "Certificate was revoked by the issuer." }, null, 2));
          return;
        }

        // Rule: Certificate should expire before 2011, otherwise verify them
        const isExpiredBefore2011 = (expiryDate) => {
          if (!expiryDate) return false;
          const match = String(expiryDate).match(/(\d{4})/);
          if (match) return parseInt(match[1], 10) < 2011;
          return expiryDate < '2011-01-01';
        };

        if (isExpiredBefore2011(record.expiry_date)) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: "EXPIRED", certificate_id: certId, message: `Certificate expired on ${record.expiry_date} (Expired before 2011)` }, null, 2));
          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: "VALID",
          certificate_id: record.certificate_id,
          recipient_name: record.recipient_name,
          course: record.course,
          issued_date: record.issued_date,
          issuer: record.issuer,
          message: "Certificate is genuine and active."
        }, null, 2));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  const filePath = path.join(PUBLIC_DIR, pathname);

  // Security check: prevent path traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': 'no-cache'
    });

    const readStream = fs.createReadStream(filePath);
    readStream.pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`Certificate Verification Engine running at http://localhost:${PORT}`);
});
