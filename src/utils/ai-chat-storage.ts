/**
 * Utility para gestionar el almacenamiento del chat de IA
 * 
 * Guarda y recupera el chatId de sessionStorage para permitir
 * recuperar el historial del chat si el usuario se sale accidentalmente.
 */

const CHAT_ID_KEY = "totalapp_ai_chat_id";
const CHAT_ID_TIMESTAMP_KEY = "totalapp_ai_chat_timestamp";
const CHAT_EXPIRY_TIME = 15 * 60 * 1000; // 15 minutos en milisegundos

/**
 * Guarda el chatId en sessionStorage con timestamp
 * @param chatId - ID único del chat
 */
export const saveChatId = (chatId: string): void => {
  try {
    sessionStorage.setItem(CHAT_ID_KEY, chatId);
    sessionStorage.setItem(CHAT_ID_TIMESTAMP_KEY, Date.now().toString());
  } catch (error) {
    console.warn('Error al guardar chatId en sessionStorage:', error);
  }
};

/**
 * Recupera el chatId de sessionStorage si existe y no ha expirado
 * @returns chatId si existe y es válido, null en caso contrario
 */
export const getChatId = (): string | null => {
  try {
    const chatId = sessionStorage.getItem(CHAT_ID_KEY);
    const timestampStr = sessionStorage.getItem(CHAT_ID_TIMESTAMP_KEY);

    if (!chatId || !timestampStr) {
      return null;
    }

    const timestamp = parseInt(timestampStr, 10);
    const now = Date.now();
    const elapsed = now - timestamp;

    // Verificar si ha expirado (más de 15 minutos)
    if (elapsed > CHAT_EXPIRY_TIME) {
      clearChatId();
      return null;
    }

    return chatId;
  } catch (error) {
    console.warn('Error al recuperar chatId de sessionStorage:', error);
    return null;
  }
};

/**
 * Limpia el chatId de sessionStorage
 */
export const clearChatId = (): void => {
  try {
    sessionStorage.removeItem(CHAT_ID_KEY);
    sessionStorage.removeItem(CHAT_ID_TIMESTAMP_KEY);
  } catch (error) {
    console.warn('Error al limpiar chatId de sessionStorage:', error);
  }
};

