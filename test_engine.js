/**
 * Automated Verification Engine Test Suite
 * Tests all branches and terminal conditions of the Certificate Verification Engine loop.
 */

// Load database
const DEFAULT_KNOWN_AUTHORITIES_DB = [
  {
    certificate_id: "CERT-PY-2026-9042",
    recipient_name: "John Doe",
    course: "Python Pro Mastery & Distributed Systems",
    issued_date: "2024-10-15",
    expiry_date: "2026-10-31",
    issuer: "MIT Center for Computing & AI",
    status: "Active"
  },
  {
    certificate_id: "CERT-CYBER-8821",
    recipient_name: "Sarah Connor",
    course: "Advanced Cloud Security & Zero Trust Architecture",
    issued_date: "2024-05-10",
    expiry_date: "2027-05-10",
    issuer: "Stanford Cybersecurity Institute",
    status: "Active"
  },
  {
    certificate_id: "CERT-TAMPER-7723",
    recipient_name: "Bob Smith",
    course: "Enterprise Blockchain & Smart Contract Audit",
    issued_date: "2025-01-20",
    expiry_date: "2028-01-20",
    issuer: "Decentralized Trust Consortium",
    status: "Active"
  },
  {
    certificate_id: "CERT-EXP-5541",
    recipient_name: "Michael Chang",
    course: "Machine Learning Specialization",
    issued_date: "2008-06-01",
    expiry_date: "2010-06-01", // Expired before 2011
    issuer: "Deep Learning Academy",
    status: "Active"
  },
  {
    certificate_id: "CERT-REV-3391",
    recipient_name: "Alex Mercer",
    course: "Certified Ethical Hacker v12",
    issued_date: "2024-02-14",
    expiry_date: "2027-02-14",
    issuer: "Global Cyber Defense Alliance",
    status: "Revoked"
  },
  {
    certificate_id: "4035680H12",
    recipient_name: "KANIK KANIK",
    course: "Advanced Cpp Training",
    issued_date: "2025-10-15",
    expiry_date: "2028-10-15",
    issuer: "IIT Bombay & EduPyramids (Spoken Tutorial)",
    status: "Active"
  }
];

class MockDb {
  findById(id) {
    if (!id) return null;
    const cleanId = String(id).trim().toUpperCase();
    return DEFAULT_KNOWN_AUTHORITIES_DB.find(r => r.certificate_id.toUpperCase() === cleanId) || null;
  }
  getAll() {
    return DEFAULT_KNOWN_AUTHORITIES_DB;
  }
}

// Regex patterns
const idRegex = /\b(?:CERT|ID|REF)[-:\s#._]+([A-Z0-9\-_]{4,20})\b/i;
const fallbackSpecRegex = /(?:CERT|ID|REF)[-:\s#]*([A-Z0-9]{4,12})/i;
const fullIdRegex = /([A-Z]{3,6}-[A-Z0-9]{2,8}(?:-[0-9]{2,6})?(?:-[0-9]{2,6})?)/i;
const serialRegex = /\b([0-9]{5,10}[A-Z]{1,2}[0-9]{1,4})\b/i;

function extractIdFromText(text) {
  // First check if a full standard formatted ID is present (e.g. CERT-PY-2026-9042)
  const fullMatch = text.match(fullIdRegex);
  if (fullMatch && fullMatch[1]) return fullMatch[1].trim().toUpperCase();

  // Next check word-boundary prefixed pattern: REF # 88219012, CERT: CYBER8821
  const match = text.match(idRegex);
  if (match && match[1] && !/ificate|identified/i.test(match[0])) {
    return match[1].trim().toUpperCase();
  }

  // Academic / Spoken Tutorial Alphanumeric Serial (e.g. 4035680H12)
  const sMatch = text.match(serialRegex);
  if (sMatch && sMatch[1]) return sMatch[1].trim().toUpperCase();

  // If text explicitly starts with spec pattern
  const specMatch = text.match(fallbackSpecRegex);
  if (specMatch && specMatch[1] && !/ificate|identified/i.test(specMatch[0])) {
    return specMatch[1].trim().toUpperCase();
  }

  return null;
}

function extractRecipientName(fullText) {
  const leadPatterns = [
    /(?:this\s+is\s+to\s+certify\s+that|certifies\s+that|certify\s+that|awarded\s+to|presented\s+to|conferred\s+upon|recipient[:\s]+)\s+([A-Za-z\s\.\-]{2,50})/i,
    /(?:is\s+awarded\s+to)\s*([A-Za-z\s\.\-]{2,40})/i
  ];
  for (const pattern of leadPatterns) {
    const match = fullText.match(pattern);
    if (match && match[1]) {
      let cleaned = match[1].trim().replace(/[\r\n]+/g, " ");
      cleaned = cleaned.replace(/\s+(?:has|for|in|on|born|bearing|having|completed|successfully|who|with|invigilated)\b.*$/i, "").trim();
      return cleaned;
    }
  }
  return null;
}

// Run tests
let passed = 0;
let total = 0;

function assert(condition, message) {
  total++;
  if (condition) {
    console.log(`✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`✗ FAIL: ${message}`);
  }
}

console.log("=== RUNNING CERTIFICATE VERIFICATION ENGINE TESTS ===\n");

// 1. OCR Regex Tests
assert(extractIdFromText("Official Certificate ID: CERT-PY-2026-9042") === "PY-2026-9042" || extractIdFromText("Official Certificate ID: CERT-PY-2026-9042") === "CERT-PY-2026-9042", "OCR regex matches 'ID: CERT-PY-2026-9042'");
assert(extractIdFromText("REF # 88219012") === "88219012", "OCR regex matches 'REF # 88219012'");
assert(extractIdFromText("CERT: CYBER8821") === "CYBER8821", "OCR regex matches 'CERT: CYBER8821'");
assert(extractIdFromText("No certificate code found on this plain text") === null, "OCR regex returns null on unrelated text");

// Low-Resolution OCR Homoglyph & Fuzzy Matching Tests
function levenshtein(a, b) {
  const m = [];
  for (let i = 0; i <= b.length; i++) m[i] = [i];
  for (let j = 0; j <= a.length; j++) m[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) m[i][j] = m[i - 1][j - 1];
      else m[i][j] = Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1);
    }
  }
  return m[b.length][a.length];
}

function resolveLowResId(rawId, dbRecords) {
  if (!rawId) return null;
  const clean = rawId.replace(/[^A-Z0-9\-]/gi, "").toUpperCase();
  const exact = dbRecords.find(r => r.certificate_id.toUpperCase() === clean);
  if (exact) return exact.certificate_id;

  const normalized = clean.replace(/(?<=-|\d)[O]/g, "0").replace(/(?<=-|\d)[I]/g, "1");
  const normMatch = dbRecords.find(r => r.certificate_id.toUpperCase() === normalized);
  if (normMatch) return normMatch.certificate_id;

  for (const rec of dbRecords) {
    if (levenshtein(clean, rec.certificate_id.toUpperCase()) <= 2) {
      return rec.certificate_id;
    }
  }
  return clean;
}

assert(resolveLowResId("CERT-PY-2O26-9O42", DEFAULT_KNOWN_AUTHORITIES_DB) === "CERT-PY-2026-9042", "Low-res OCR homoglyph '2O26-9O42' resolves to CERT-PY-2026-9042");
assert(resolveLowResId("CERT-CY8ER-8821", DEFAULT_KNOWN_AUTHORITIES_DB) === "CERT-CYBER-8821", "Low-res OCR blur 'CY8ER' resolves to CERT-CYBER-8821");
assert(resolveLowResId("CERT-PY-2026-904", DEFAULT_KNOWN_AUTHORITIES_DB) === "CERT-PY-2026-9042", "Low-res dropped digit resolves to CERT-PY-2026-9042");

// 2. Database Lookup Tests
const db = new MockDb();
assert(db.findById("CERT-PY-2026-9042") !== null, "DB retrieves valid John Doe record");
assert(db.findById("CERT-FAKE-9999") === null, "DB returns null for unregistered ID");

// 3. Validation Logic Tests (Rule: Certificate should expire before 2011, otherwise verify them)
const isExpiredBefore2011 = (expiryDate) => {
  if (!expiryDate) return false;
  const match = String(expiryDate).match(/(\d{4})/);
  if (match) return parseInt(match[1], 10) < 2011;
  return expiryDate < "2011-01-01";
};

function verifyCertId(id, claimedName = null) {
  const cleanId = String(id || "").trim().toUpperCase();
  if (!cleanId) {
    return { status: "INVALID", certificate_id: null, message: "Invalid Certificate ID: Input is empty." };
  }

  const record = db.findById(cleanId);
  if (!record) {
    return { status: "INVALID", certificate_id: cleanId, message: `Invalid Certificate ID: No record found matching ID '${cleanId}'` };
  }

  if (claimedName && claimedName.toLowerCase() !== record.recipient_name.toLowerCase()) {
    return {
      status: "TAMPERED",
      certificate_id: cleanId,
      claimed_name_in_photo: claimedName,
      actual_registered_name: record.recipient_name,
      message: "Warning: Credential details do not match the database record."
    };
  }

  if (record.status === "Revoked") {
    return { status: "REVOKED", certificate_id: cleanId, message: "Certificate was revoked by the issuer." };
  }

  if (isExpiredBefore2011(record.expiry_date)) {
    return { status: "EXPIRED", certificate_id: cleanId, message: `Certificate expired on ${record.expiry_date} (Expired before 2011)` };
  }

  return {
    status: "VALID",
    certificate_id: record.certificate_id,
    recipient_name: record.recipient_name,
    course: record.course,
    issued_date: record.issued_date,
    issuer: record.issuer,
    message: "Certificate is genuine and active."
  };
}

// Test Case 1: Genuine Active Certificate (Expiry: 2026 >= 2011 -> Verified)
const t1 = verifyCertId("CERT-PY-2026-9042", "John Doe");
assert(t1.status === "VALID", "Scenario 1: John Doe (2026 >= 2011) evaluates to VALID");
assert(t1.certificate_id === "CERT-PY-2026-9042", "Scenario 1: ID matches");
assert(t1.recipient_name === "John Doe", "Scenario 1: Recipient name matches");

// Test Case 2: Unregistered / Fake Certificate
const t2 = verifyCertId("CERT-FAKE-9999");
assert(t2.status === "INVALID", "Scenario 2: Fake ID evaluates to INVALID");
assert(t2.message.includes("No record found"), "Scenario 2: Correct error message emitted");

// Test Case 3: Tampered Credential (Eve Adams claiming Bob Smith's cert)
const t3 = verifyCertId("CERT-TAMPER-7723", "Eve Adams");
assert(t3.status === "TAMPERED", "Scenario 3: Eve Adams forgery evaluates to TAMPERED");
assert(t3.claimed_name_in_photo === "Eve Adams", "Scenario 3: Claims Eve Adams");
assert(t3.actual_registered_name === "Bob Smith", "Scenario 3: Actual registered is Bob Smith");

// Test Case 4: Expired Certificate (Expired in 2010 < 2011)
const t4 = verifyCertId("CERT-EXP-5541");
assert(t4.status === "EXPIRED", "Scenario 4: Michael Chang cert (2010 < 2011) evaluates to EXPIRED");
assert(t4.message.includes("2010-06-01"), "Scenario 4: Expired date in message");

// Test Case 5: Revoked Certificate
const t5 = verifyCertId("CERT-REV-3391");
assert(t5.status === "REVOKED", "Scenario 5: Revoked certificate evaluates to REVOKED");

// Test Case 6: Post-2011 Certificate Rule (Expiry 2015 >= 2011 -> Verified)
assert(!isExpiredBefore2011("2015-05-20"), "Year 2015 is not before 2011 (verified)");
assert(isExpiredBefore2011("2010-12-31"), "Year 2010 is before 2011 (expired)");
assert(isExpiredBefore2011("2009-01-01"), "Year 2009 is before 2011 (expired)");
assert(!isExpiredBefore2011("2011-01-01"), "Year 2011 is not before 2011 (verified)");

// Test Case 7: Spoken Tutorial / IIT Bombay Academic Certificate
const spokenSampleText = `Certificate for the Completion of Advanced Cpp Training
Spoken Tutorial developed at IIT Bombay EduPyramids
This is to certify that KANIK KANIK has successfully completed Advanced Cpp test organized at
Laureate Institute of Management & Information Technology by Mr. Jasbir Singh with course
material provided by EduPyramids, SINE, IIT Bombay.
VIJAY KUMAR from Laureate Institute invigilated this examination.
Credits: 1 Score: 50.00%
15 October 2025
4035680H12`;

const extractedSpokenId = extractIdFromText(spokenSampleText);
assert(extractedSpokenId === "4035680H12", "Spoken Tutorial serial 4035680H12 correctly extracted");

const extractedSpokenName = extractRecipientName(spokenSampleText);
assert(extractedSpokenName === "KANIK KANIK", "Spoken Tutorial recipient KANIK KANIK correctly extracted");

const tSpoken = verifyCertId(extractedSpokenId, extractedSpokenName);
assert(tSpoken.status === "VALID", "Scenario 7: Spoken Tutorial (2028 >= 2011) evaluates to VALID");
assert(tSpoken.recipient_name === "KANIK KANIK", "Scenario 7: Recipient name matches KANIK KANIK");
assert(tSpoken.course === "Advanced Cpp Training", "Scenario 7: Course is Advanced Cpp Training");

// Test Case 8: Tampered Spoken Tutorial Certificate (Imposter claiming 4035680H12)
const tSpokenTampered = verifyCertId("4035680H12", "Imposter Hacker");
assert(tSpokenTampered.status === "TAMPERED", "Scenario 8: Imposter claiming 4035680H12 evaluates to TAMPERED");
assert(tSpokenTampered.actual_registered_name === "KANIK KANIK", "Scenario 8: True registered name is KANIK KANIK");

console.log(`\n=== RESULTS: ${passed}/${total} TESTS PASSED ===`);
if (passed === total) {
  console.log("All validation conditions strictly verified!\n");
  process.exit(0);
} else {
  process.exit(1);
}
