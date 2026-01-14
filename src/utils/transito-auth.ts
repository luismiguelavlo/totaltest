import crypto from "crypto";

interface TransitoAuth {
  login: string;
  nonce: string;
  seed: string;
  tranKey: string;
}

/**
 * Genera el bloque de autenticación requerido por la API de tránsito.
 *
 * El algoritmo sigue la especificación utilizada en Postman:
 * - nonce: string aleatorio, enviado en Base64
 * - seed: fecha actual en formato ISO 8601
 * - digest: nonce + seed + secretKey
 * - tranKey: SHA256(digest) codificado en Base64
 *
 * Tanto el login como el secretKey se obtienen desde variables de entorno
 * del servidor para no exponer credenciales en el cliente.
 */
export const buildTransitoAuth = (): TransitoAuth => {
  const login = process.env.TRAN_USER;
  const secretKey = process.env.TRAN_SECRET_KEY;

  if (!login) {
    throw new Error("TRAN_USER is not configured");
  }

  if (!secretKey) {
    throw new Error("TRAN_SECRET_KEY is not configured");
  }

  // Generar nonce como string aleatorio criptográficamente seguro
  // IMPORTANTE: Usar crypto.randomBytes() en lugar de Math.random() para seguridad criptográfica
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const charactersLength = characters.length;
  let rawNonce = "";
  // Generar 16 bytes aleatorios criptográficamente seguros
  const randomBytes = crypto.randomBytes(16);
  for (let i = 0; i < 16; i++) {
    // Usar bytes aleatorios criptográficamente seguros en lugar de Math.random()
    const randomIndex = randomBytes[i] % charactersLength;
    rawNonce += characters.charAt(randomIndex);
  }

  // Codificar nonce en Base64 (este es el que se envía en el body)
  const nonceBase64 = Buffer.from(rawNonce, "utf-8").toString("base64");

  // Generar seed en formato ISO 8601
  const seed = new Date().toISOString();

  // Crear digest para tranKey: nonce (en texto plano, NO base64) + seed + secretKey
  const digest = `${rawNonce}${seed}${secretKey}`;

  // Calcular SHA-256 del digest y codificarlo en Base64 (equivalente a CryptoJS.SHA256(...).toString(CryptoJS.enc.Base64))
  const tranKey = crypto
    .createHash("sha256")
    .update(digest, "utf8")
    .digest("base64");

  // Importante: devolver los campos en el mismo orden lógico que en Postman
  return {
    login,
    tranKey,
    nonce: nonceBase64,
    seed,
  };
};


