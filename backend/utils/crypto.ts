import crypto from "crypto";

const ALGORITHM = "aes-256-cbc";
// Fallback key and IV for demonstration/local testing, but ideally loaded from process.env
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY 
  ? crypto.scryptSync(process.env.ENCRYPTION_KEY, "salt", 32)
  : Buffer.from("f4b1d6f7a8e9c0b1a2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5", "hex"); // 32 bytes

// Password hash using pbkdf2
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, originalHash] = storedHash.split(":");
  if (!salt || !originalHash) return false;
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(originalHash, "hex"));
}

// AES-256-CBC encryption for finance / personal data
export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return `${iv.toString("hex")}:${encrypted}`;
}

export function decrypt(encryptedText: string): string {
  try {
    const [ivHex, encryptedData] = encryptedText.split(":");
    if (!ivHex || !encryptedData) return encryptedText;
    const iv = Buffer.from(ivHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedData, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (error) {
    console.warn("Decryption failed fallback used");
    return encryptedText;
  }
}

// Simple JSON web token signing / verification using Node crypto
// Since we want standard, zero-dependency JWT implementation that compiles flawlessly on any node runtime!
export function signJWT(payload: any, expiresIn: number = 3600 * 24): string {
  const header = { alg: "HS256", typ: "JWT" };
  const base64Header = Buffer.from(JSON.stringify(header)).toString("base64url");
  
  const extPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + expiresIn
  };
  const base64Payload = Buffer.from(JSON.stringify(extPayload)).toString("base64url");
  
  const jwtSecret = process.env.JWT_SECRET || "nexus-super-secret-key-13579";
  const signature = crypto
    .createHmac("sha256", jwtSecret)
    .update(`${base64Header}.${base64Payload}`)
    .digest("base64url");
    
  return `${base64Header}.${base64Payload}.${signature}`;
}

export function verifyJWT(token: string): any | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    
    const jwtSecret = process.env.JWT_SECRET || "nexus-super-secret-key-13579";
    const expectedSignature = crypto
      .createHmac("sha256", jwtSecret)
      .update(`${header}.${payload}`)
      .digest("base64url");
      
    if (signature !== expectedSignature) return null;
    
    const decodedPayload = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (decodedPayload.exp && decodedPayload.exp < Date.now() / 1000) {
      return null; // Expired
    }
    return decodedPayload;
  } catch (e) {
    return null;
  }
}
