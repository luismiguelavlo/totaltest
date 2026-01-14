"use client";

import React, { useCallback, useRef, useEffect, useMemo } from "react";
import { AnimatePresence } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import { ScrollPanel } from "primereact/scrollpanel";
import { Navbar } from "@/components/commons/navbar/Navbar";
import {
  MessageItem,
  ChatInput,
  Greeting,
  ThinkingMessage,
  SuggestedActions,
} from "@/app/(portal)/_components/ai-chat";
import type { ChatMessage, TaxesCheckoutPayload, TaxesWidgetDescriptor, TaxesWidgetProps } from "@/types/ai-chat.types";
import { useAIChat, useAIAuth, useTaxesWidgets, useErrorHandler, useUserProfile, useGetToken, useCheckout } from "@/hooks";
import { TAXES_KEYWORDS } from "@/app/lib/constants/ai-chat";
import { aiTokenManager } from "@/utils/ai-token-manager";
import { getChatHistoryAction } from "@/actions/ai-chat/chat/get-chat-history.action";
import { sendChatMessageAction } from "@/actions/ai-chat/chat/send-chat-message.action";
import { aiGetUserProfileAction } from "@/actions/ai-chat/auth/ai-get-user-profile.action";
import { saveChatId, getChatId, clearChatId } from "@/utils/ai-chat-storage";
import { buildPaymentDataSCIFromTaxData } from "@/utils/payment-helpers";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";
import styles from "./AIChatPage.module.scss";

/**
 * Props del componente AIChatPage
 */
interface AIChatPageProps {
  username: string; // ⚠️ Deprecated: Ya no se usa - el componente usa aiLoginAction (Server Action)
  password: string; // ⚠️ Deprecated: Ya no se usa - el componente usa aiLoginAction (Server Action)
  sciUsername: string; // ⚠️ Deprecated: Ya no se usa - el componente usa getTokenAction (Server Action)
  sciPassword: string; // ⚠️ Deprecated: Ya no se usa - el componente usa getTokenAction (Server Action)
}

/**
 * Interfaz visual de chat de IA en pantalla completa
 * 
 * Este componente proporciona una interfaz completa de chat con animaciones.
 * Integra la API real de IA para procesar mensajes y obtener respuestas del asistente.
 * 
 * **Autenticación automática:**
 * Al montar el componente, se autentica automáticamente usando `aiLoginAction` (Server Action).
 * Las credenciales de IA se obtienen directamente del servidor (variables de entorno),
 * manteniéndolas seguras y no exponiéndolas al cliente.
 * El token JWT se almacena y reutiliza para todas las peticiones hasta que expire (30 minutos).
 * 
 * @example
 * ```tsx
 * <AIChatPage 
 *   username="" // Deprecated - no se usa
 *   password="" // Deprecated - no se usa
 *   sciUsername="" // Deprecated - no se usa
 *   sciPassword="" // Deprecated - no se usa
 * />
 * ```
 * 
 * @remarks
 * **Seguridad mejorada:**
 * - Las credenciales de IA (`AI_USERNAME`, `AI_PASSWORD`) ya no se pasan como props
 * - Se obtienen directamente del servidor en `aiLoginAction` (Server Action)
 * - Esto mantiene las credenciales más seguras y no las expone al cliente
 * 
 * **Credenciales de SCI:**
 * - `UAPI`: Usuario para autenticación en la API de SCI (checkout)
 * - `PAPI`: Contraseña para autenticación en la API de SCI (checkout)
 * - Ya no se pasan como props - se obtienen del servidor en `getTokenAction` (Server Action)
 * - Esto mantiene las credenciales más seguras y no las expone al cliente
 */
export const AIChatPage: React.FC<AIChatPageProps> = ({ username, password, sciUsername, sciPassword }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { handleError } = useErrorHandler();
  
  // ✨ Detectar modo invitado
  const isGuestMode = searchParams.get('mode') === 'guest';
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  
  // Usar ref para handleError para evitar re-renders
  const handleErrorRef = useRef(handleError);
  useEffect(() => {
    handleErrorRef.current = handleError;
  });

  // Hooks
  const { login, isAuthenticated, error: authError } = useAIAuth();
  const {
    messages,
    input,
    isTyping,
    setMessages,
    setIsTyping,
    handleInputChange,
    resetInput,
  } = useAIChat();
  
  // Estados locales para chatId y error
  const [chatId, setChatId] = React.useState<string | null>(null);
  const [chatError, setChatError] = React.useState<string | null>(null);
  
  // Ref para cache del perfil de usuario
  const userProfileRef = useRef<{ user_id: string; username: string } | null>(null);

  // Hook de widgets de impuestos con opciones reactivas (declarado temprano para usar en sendMessage)
  const taxesWidgetsOptions = useMemo(() => ({
    chatId: chatId ?? null,
    userProfile: userProfileRef.current ?? null,
  }), [chatId]);
  
  const taxesWidgets = useTaxesWidgets(taxesWidgetsOptions);

  // Usar refs para mantener referencias estables a las funciones de taxesWidgets
  const taxesWidgetsRef = useRef(taxesWidgets);
  useEffect(() => {
    taxesWidgetsRef.current = taxesWidgets;
  }, [taxesWidgets]);

  // Auto-scroll al final cuando hay nuevos mensajes
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages, scrollToBottom]);

  // Ref para rastrear si ya se intentó hacer login (evitar llamadas duplicadas)
  const loginAttemptedRef = useRef(false);
  const loginInProgressRef = useRef(false);

  // Memoizar la función de auto-login para evitar ejecuciones múltiples
  const shouldAutoLogin = useMemo(() => {
    return !isAuthenticated && !loginAttemptedRef.current && !loginInProgressRef.current;
  }, [isAuthenticated]);

  // Autenticación automática al montar el componente (solo una vez)
  useEffect(() => {
    // Verificar condiciones antes de ejecutar
    if (!shouldAutoLogin) {
      return;
    }

    // Doble verificación con refs (defensa contra ejecuciones concurrentes)
    if (loginAttemptedRef.current || loginInProgressRef.current) {
      return;
    }

    // Marcar como intentado y en progreso ANTES de la llamada
    loginAttemptedRef.current = true;
    loginInProgressRef.current = true;

    const autoLogin = async () => {
      try {
        // Autenticar automáticamente usando Server Action (sin credenciales - usa variables de entorno del servidor)
        await login();
      } catch (error: unknown) {
        // Resetear el flag de intentado para permitir reintento
        loginAttemptedRef.current = false;
        // El error ya se maneja en useAIAuth
        // Registrar el error para debugging sin mostrar al usuario (evita re-renders infinitos)
        logger.error("Error en auto-login de IA", error instanceof Error ? error : new Error(String(error)), {
          component: "AIChatPage",
          action: "autoLogin",
        });
      } finally {
        // Marcar como completado (éxito o error)
        loginInProgressRef.current = false;
      }
    };

    autoLogin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldAutoLogin, login, username, password, sciUsername, sciPassword]); // Removido handleError para evitar loops infinitos

  // Recuperar historial del chat al montar si existe un chatId guardado
  const [isRestoringHistory, setIsRestoringHistory] = React.useState(false);
  const historyRestoredRef = useRef(false);
  
  // Ref para processAssistantResponse para evitar problemas de closure en el useEffect
  const processAssistantResponseRef = useRef<((message: ChatMessage, allMessages: ChatMessage[]) => ChatMessage) | null>(null);
  
  // Refs para evitar problemas de closure en el useEffect de restauración
  const messagesRef = useRef(messages);
  const chatIdRef = useRef(chatId);
  
  // Ref para rastrear qué mensajes ya fueron procesados para evitar loops infinitos
  const processedMessagesRef = useRef<Set<string>>(new Set());
  
  // Actualizar refs cuando cambian los valores
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  
  useEffect(() => {
    chatIdRef.current = chatId;
  }, [chatId]);

  /**
   * Función para reiniciar el chat (nueva conversación)
   * Limpia el chatId, los mensajes y el storage
   */
  const handleRefreshChat = useCallback(() => {
    // Limpiar chatId del estado
    setChatId(null);
    
    // Limpiar chatId del storage
    clearChatId();
    
    // Limpiar mensajes
    setMessages([]);
    
    // Limpiar el set de mensajes procesados
    processedMessagesRef.current.clear();
    
    // Resetear el input
    resetInput();
    
    // Resetear el flag de historial restaurado para permitir restaurar en el futuro si es necesario
    historyRestoredRef.current = false;
    
    // Limpiar widgets - resetear todos los widgets existentes
    // Los widgets se limpian automáticamente cuando se limpian los mensajes,
    // pero también los reseteamos explícitamente para asegurar consistencia
    if (taxesWidgetsRef.current?.widgetStates) {
      const widgetIds = Object.keys(taxesWidgetsRef.current.widgetStates);
      widgetIds.forEach((widgetId) => {
        taxesWidgetsRef.current.handleReset?.(widgetId);
      });
    }
    
    // Limpiar error si existe
    setChatError(null);
    
    // Focus en el input
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, [resetInput]);

  // Funciones auxiliares para restaurar historial del chat
  const validateAndGetData = useCallback((): { savedChatId: string; token: string } | null => {
    const savedChatId = getChatId();
    if (!savedChatId) {
      return null;
    }

    if (!aiTokenManager.isTokenValid()) {
      clearChatId();
      return null;
    }

    const token = aiTokenManager.getToken();
    if (!token) {
      clearChatId();
      return null;
    }

    return { savedChatId, token };
  }, []);

  const extractPlateFromTaxData = useCallback((taxData: { informacionMunicipal?: any[] }): string => {
    if (!Array.isArray(taxData.informacionMunicipal) || taxData.informacionMunicipal.length === 0) {
      return "";
    }

    const firstItem = taxData.informacionMunicipal[0] as { placa?: string };
    return firstItem?.placa?.toUpperCase().trim() ?? "";
  }, []);

  const updateWidgetWithTaxData = useCallback((
    processedMessage: ChatMessage,
    taxData: { informacionMunicipal?: any[] }
  ) => {
    const placa = extractPlateFromTaxData(taxData);
    if (!placa) {
      return;
    }

    const taxesWidget = processedMessage.widgets?.find(w => w.type === "taxes-widget");
    if (taxesWidget) {
      taxesWidgetsRef.current.updateWidgetWithTaxData(taxesWidget.id, taxData, placa);
    }
  }, [extractPlateFromTaxData]);

  const processAssistantMessageWithTaxData = useCallback((
    chatMessage: ChatMessage,
    taxData: unknown,
    restoredMessages: ChatMessage[]
  ): ChatMessage => {
    const processFn = processAssistantResponseRef.current;
    const processedMessage = processFn ? processFn(chatMessage, restoredMessages) : chatMessage;

    if (typeof taxData === "object" && taxData !== null) {
      updateWidgetWithTaxData(processedMessage, taxData as { informacionMunicipal?: any[] });
    }

    return processedMessage;
  }, [updateWidgetWithTaxData]);

  const rebuildMessagesFromHistory = useCallback((
    history: { messages: any[]; messagesWithTaxData?: any[] }
  ): ChatMessage[] => {
    const restoredMessages: ChatMessage[] = [];
    const messagesWithTaxData = history.messagesWithTaxData ?? history.messages.map(msg => ({
      ...msg,
      taxData: null,
    }));

    for (let i = 0; i < history.messages.length; i++) {
      const msg = history.messages[i];
      const msgWithTaxData = messagesWithTaxData[i];

      const chatMessage: ChatMessage = {
        id: `${msg.role}-${msg.timestamp.getTime()}-${i}`,
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp,
      };

      if (msg.role === "assistant" && msgWithTaxData.taxData) {
        const processedMessage = processAssistantMessageWithTaxData(
          chatMessage,
          msgWithTaxData.taxData,
          restoredMessages
        );
        restoredMessages.push(processedMessage);
      } else {
        restoredMessages.push(chatMessage);
      }
    }

    return restoredMessages;
  }, [processAssistantMessageWithTaxData]);

  const handleRestoreError = useCallback((error: unknown) => {
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes("404") || errorMessage.includes("not found")) {
      clearChatId();
    }
  }, []);

  useEffect(() => {
    // Solo intentar restaurar historial si:
    // 1. Ya está autenticado
    // 2. No hay mensajes aún (usar ref para evitar dependencia)
    // 3. No se ha intentado restaurar antes
    // 4. No hay chatId en estado (usar ref para evitar dependencia)
    // 5. No se está restaurando actualmente
    if (!isAuthenticated || messagesRef.current.length > 0 || historyRestoredRef.current || chatIdRef.current || isRestoringHistory) {
      return;
    }

    // Marcar como intentado ANTES de ejecutar para evitar múltiples ejecuciones
    historyRestoredRef.current = true;

    const restoreChatHistory = async () => {
      const data = validateAndGetData();
      if (!data) {
        return;
      }

      setIsRestoringHistory(true);

      try {
        const result = await getChatHistoryAction(data.savedChatId, data.token);
        
        if (!result.success || !result.data) {
          throw new Error(result.error ?? "Error al obtener el historial");
        }

        const history = result.data;
        setChatId(history.chatId);

        const restoredMessages = rebuildMessagesFromHistory(history);
        setMessages(restoredMessages);
        
        restoredMessages.forEach(msg => {
          processedMessagesRef.current.add(msg.id);
        });
      } catch (error: unknown) {
        handleRestoreError(error);
      } finally {
        setIsRestoringHistory(false);
      }
    };

    // Ejecutar restoreChatHistory solo una vez
    restoreChatHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]); // Solo ejecutar cuando cambie la autenticación

  // Focus en el input cuando se monta
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Mostrar error si hay alguno del hook de chat
  // NO usar handleError aquí porque lanza errores que causan re-renders infinitos
  useEffect(() => {
    // Los errores se manejan silenciosamente para evitar loops infinitos
  }, [chatError]); // Removido handleError de dependencias

  // Mostrar error si hay alguno del hook de autenticación
  // NO usar handleError aquí porque lanza errores que causan re-renders infinitos
  useEffect(() => {
    // Los errores se manejan silenciosamente para evitar loops infinitos
  }, [authError]); // Removido handleError de dependencias

  /**
   * Procesa la respuesta del asistente y detecta si necesita widget de impuestos
   * 
   * Esta función analiza la respuesta del asistente y, si detecta palabras clave
   * relacionadas con impuestos, agrega el widget correspondiente al mensaje.
   * 
   * IMPORTANTE: Solo muestra el widget si:
   * 1. El mensaje contiene palabras clave específicas que piden la placa
   * 2. NO hay ya un widget de impuestos en los mensajes anteriores
   * 3. El mensaje NO contiene taxData (si ya tiene datos, no necesita pedir la placa)
   */
  // Usar ref para taxesWidgets en processAssistantResponse también
  const processAssistantResponse = useCallback((message: ChatMessage, allMessages: ChatMessage[]): ChatMessage => {
    // Verificar si ya existe un widget de impuestos en los mensajes anteriores
    const hasExistingWidget = allMessages.some((msg) => 
      msg.widgets?.some((w) => w.type === "taxes-widget")
    );

    // Si ya hay un widget, no mostrar otro
    if (hasExistingWidget) {
      return message;
    }

    // Verificar si el mensaje contiene taxData (si ya tiene datos, no necesita pedir la placa)
    // Esto se verifica en el componente que llama a esta función

    const messageLower = message.content.toLowerCase();
    
    // Verificar que el mensaje realmente esté pidiendo la placa (frases más específicas)
    const asksForPlate = TAXES_KEYWORDS.some((k) => messageLower.includes(k));
    
    // Verificar que NO esté mostrando resultados (si menciona "tiene X vigencias", ya no necesita pedir la placa)
    const hasResults = messageLower.includes("tiene") && 
                      (messageLower.includes("vigencias") || messageLower.includes("vigencia"));

    if (asksForPlate && !hasResults) {
      const widgetId = `taxes-${Date.now()}`;
      taxesWidgetsRef.current.initializeWidget(widgetId);

      return {
        ...message,
        widgets: [
          {
            id: widgetId,
            type: "taxes-widget" as const,
            props: {} as TaxesWidgetProps, // Se completa en messagesWithWidgets
          },
        ],
      };
    }

    return message;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Usar ref para evitar dependencia circular

  // Actualizar el ref cuando processAssistantResponse se define
  useEffect(() => {
    processAssistantResponseRef.current = processAssistantResponse;
  }, [processAssistantResponse]);

  // ===== FUNCIONES AUXILIARES PARA sendMessage =====

  /**
   * Valida el token de autenticación
   */
  const validateAuthToken = (): void => {
    const tokenValid = aiTokenManager.isTokenValid();
    if (!tokenValid) {
      const errorMessage = "Debes autenticarte primero para usar el chat de IA.";
      setChatError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  /**
   * Obtiene el perfil del usuario (usa cache si está disponible)
   */
  const getUserProfileForMessage = async (): Promise<{ user_id: string; username: string } | null> => {
    let profile = userProfileRef.current;
    if (profile) {
      return profile;
    }

    try {
      const token = aiTokenManager.getToken();
      if (!token) {
        return null;
      }

      const result = await aiGetUserProfileAction(token);
      if (result.success && result.data) {
        profile = {
          user_id: result.data.user_id,
          username: result.data.username,
        };
        userProfileRef.current = profile;
        return profile;
      }
    } catch (err) {
      // Continuar sin perfil si falla, pero registrar el error
      logger.error("Error al obtener perfil de usuario de IA", err, {
        component: "AIChatPage",
        action: "getUserProfile",
      });
    }

    return null;
  };

  /**
   * Extrae la placa del mensaje o del taxData
   */
  const extractPlateFromResponse = (
    message: string,
    taxData: Record<string, unknown> | null
  ): string => {
    // Formato carro: ABC123 (3 letras + 3 números) o moto: CKR72E (3 letras + 2 números + 1 letra)
    const carPlatePattern = /\b[A-Z]{3}\d{3}\b/;
    const carPlateMatch = carPlatePattern.exec(message);
    if (carPlateMatch) {
      return carPlateMatch[0];
    }

    const motorcyclePlatePattern = /\b[A-Z]{3}\d{2}[A-Z]\b/;
    const motorcyclePlateMatch = motorcyclePlatePattern.exec(message);
    if (motorcyclePlateMatch) {
      return motorcyclePlateMatch[0];
    }

    if (!taxData) {
      return "ABC123"; // Por defecto
    }

    const informacionMunicipal = taxData.informacionMunicipal;
    if (Array.isArray(informacionMunicipal) && informacionMunicipal.length > 0) {
      const firstItem = informacionMunicipal[0] as { placa?: string };
      if (firstItem?.placa) {
        return firstItem.placa;
      }
    }

    const informacionDepartamental = taxData.informacionDepartamental;
    if (Array.isArray(informacionDepartamental) && informacionDepartamental.length > 0) {
      const firstItem = informacionDepartamental[0] as { placa?: string };
      if (firstItem?.placa) {
        return firstItem.placa;
      }
    }

    return "ABC123"; // Por defecto
  };

  /**
   * Crea un mensaje con widget de impuestos cuando hay taxData
   */
  const createMessageWithTaxWidget = (
    assistantMessage: ChatMessage,
    taxData: Record<string, unknown>,
    placa: string
  ): ChatMessage => {
    const widgetId = `taxes-${Date.now()}`;
    taxesWidgetsRef.current.initializeWidget(widgetId);
    
    taxesWidgetsRef.current.updateWidgetWithTaxData(widgetId, taxData, placa);

    return {
      ...assistantMessage,
      widgets: [
        {
          id: widgetId,
          type: "taxes-widget" as const,
          props: {} as TaxesWidgetProps,
        },
      ],
    };
  };

  /**
   * Actualiza el chatId si es necesario
   */
  const updateChatIdIfNeeded = (responseChatId: string | null | undefined): void => {
    if (!responseChatId) {
      return;
    }

    if (!chatId || responseChatId !== chatId) {
      setChatId(responseChatId);
      saveChatId(responseChatId);
    }
  };

  /**
   * Procesa la respuesta del asistente
   */
  const processAssistantMessage = (
    assistantMessage: ChatMessage,
    response: { message: string; taxData?: unknown },
    userMessage: ChatMessage,
    currentMessages: ChatMessage[]
  ): ChatMessage => {
    if (response.taxData && typeof response.taxData === "object") {
      const taxData = response.taxData as Record<string, unknown>;
      const placa = extractPlateFromResponse(response.message, taxData);
      return createMessageWithTaxWidget(assistantMessage, taxData, placa);
    }

    return processAssistantResponse(assistantMessage, currentMessages);
  };

  /**
   * Función para enviar mensajes al chat
   */
  const sendMessage = useCallback(async (messageText: string) => {
    if (!messageText.trim() || isTyping) return;

    validateAuthToken();

    setIsTyping(true);
    setChatError(null);

    try {
      const profile = await getUserProfileForMessage();

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: messageText.trim(),
        timestamp: new Date(),
      };

      setMessages((prev) => {
        const newMessages = [...prev, userMessage];
        processedMessagesRef.current.add(userMessage.id);
        return newMessages;
      });

      const token = aiTokenManager.getToken();
      if (!token) {
        const errorMessage = "No hay token de autenticación. Por favor, inicia sesión primero.";
        setChatError(errorMessage);
        throw new Error(errorMessage);
      }

      const result = await sendChatMessageAction(
        {
          message: messageText.trim(),
          chatId: chatId ?? null,
          userId: profile?.user_id ?? null,
          userName: profile?.username ?? null,
        },
        token
      );
      
      if (!result.success || !result.data) {
        throw new Error(result.error ?? "Error al enviar el mensaje");
      }
      
      const response = result.data;
      updateChatIdIfNeeded(response.chatId);

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.message,
        timestamp: response.timestamp,
      };

      const currentMessages = [...messages, userMessage];
      const processedMessage = processAssistantMessage(
        assistantMessage,
        response,
        userMessage,
        currentMessages
      );

      setMessages((prev) => {
        const newMessages = [...prev, processedMessage];
        processedMessagesRef.current.add(processedMessage.id);
        return newMessages;
      });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Error al enviar el mensaje. Por favor, intenta de nuevo.";
      setChatError(errorMessage);
    } finally {
      setIsTyping(false);
    }
  }, [chatId, isTyping, setMessages, setIsTyping, messages, processAssistantResponse]);

  /**
   * Maneja el envío de un mensaje
   * 
   * Usa la función sendMessage local que integra la API real de IA.
   */
  const handleSend = useCallback(async () => {
    if (!input.trim() || isTyping) return;

    const messageText = input.trim();
    resetInput();
    
    // Enviar mensaje usando la función local
    await sendMessage(messageText);
  }, [input, isTyping, resetInput, sendMessage]);

  /**
   * Maneja el envío desde una sugerencia
   */
  const handleSuggestion = useCallback(
    async (suggestion: string) => {
      // Enviar mensaje usando la función local
      await sendMessage(suggestion);
    },
    [sendMessage]
  );

  // Hooks para checkout
  const { fetchProfile } = useUserProfile();
  const { getToken } = useGetToken();
  const { generateCheckout, isLoading: isCheckoutLoading } = useCheckout();

  /**
   * Handler para teclas del input
   */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  /**
   * Busca el widget que contiene los datos de la placa
   */
  const findWidgetByPlate = useCallback((widgetStates: typeof taxesWidgets.widgetStates, placaNormalizada: string) => {
    // Primero intentar buscar por placa exacta
    let widgetEntry = Object.entries(widgetStates).find(([_, state]) => {
      const statePlaca = state.resultado?.placa?.toUpperCase().trim();
      return statePlaca === placaNormalizada && state.taxData;
    });
    
    // Si no se encuentra, buscar cualquier widget con taxData (útil si solo hay uno)
    if (!widgetEntry) {
      const widgetsWithTaxData = Object.entries(widgetStates).filter(([_, state]) => 
        state.taxData && 
        state.taxData !== null &&
        typeof state.taxData === "object" &&
        "informacionMunicipal" in state.taxData
      );
      
      if (widgetsWithTaxData.length === 1) {
        widgetEntry = widgetsWithTaxData[0];
      }
    }

    return widgetEntry;
  }, []);

  /**
   * Valida el taxData y lanza errores si no es válido
   */
  const validateTaxData = useCallback((taxData: { informacionMunicipal?: any[] } | null) => {
    if (!taxData || typeof taxData !== "object") {
      throw new Error("Los datos de impuestos no tienen el formato correcto. Por favor, consulta nuevamente.");
    }

    if (!taxData.informacionMunicipal || !Array.isArray(taxData.informacionMunicipal) || taxData.informacionMunicipal.length === 0) {
      throw new Error("No hay vigencias municipales para procesar el pago.");
    }
  }, []);

  /**
   * Obtiene el perfil del usuario o un perfil invitado si está en modo invitado
   */
  const getUserProfile = useCallback(async () => {
    if (isGuestMode) {
      return {
        id: "",
        email: "",
        fullName: "",
        phoneNumber: "",
        department: "",
        documentType: "CC",
        documentNumber: "",
      };
    }

    const userProfile = await fetchProfile();
    if (!userProfile) {
      throw new Error("No se pudo obtener el perfil del usuario. Por favor, intenta nuevamente.");
    }
    return userProfile;
  }, [isGuestMode, fetchProfile]);

  /**
   * Handler para checkout de impuestos
   * 
   * Este handler implementa el flujo completo de checkout:
   * 1. Busca el widget que contiene los datos de la placa
   * 2. Obtiene el taxData original del widget
   * 3. Obtiene el perfil del usuario
   * 4. Construye PaymentDataSCI desde taxData
   * 5. Obtiene el token de autenticación
   * 6. Genera el checkout y redirige al usuario
   */
  const handleTaxesCheckout = useCallback(
    async (payload: TaxesCheckoutPayload) => {
      try {
        // 1. Buscar el widget que contiene los datos de esta placa
        const widgetStates = taxesWidgets.widgetStates;
        const placaNormalizada = payload.placa.toUpperCase().trim();
        const widgetEntry = findWidgetByPlate(widgetStates, placaNormalizada);

        if (!widgetEntry) {
          throw new Error("No se encontraron datos de impuestos para esta placa. Por favor, consulta nuevamente.");
        }

        const [, widgetState] = widgetEntry;
        const taxData = widgetState.taxData as { informacionMunicipal?: any[] } | null;
        validateTaxData(taxData);

        // 2. Obtener perfil del usuario
        const userProfile = await getUserProfile();

        // 3. Construir PaymentDataSCI desde taxData
        const paymentData = buildPaymentDataSCIFromTaxData(
          taxData as { informacionMunicipal: any[] },
          userProfile,
          "PSE",
          isGuestMode
        );

        if (!paymentData) {
          throw new Error("No se pudo construir los datos de pago. Por favor, verifica que los datos sean correctos.");
        }

        // 4. Obtener token de autenticación de SCI (igual que en cart)
        const token = await getToken();

        // 5. Generar checkout
        const checkoutUrl = await generateCheckout(paymentData, token);

        if (!checkoutUrl || typeof checkoutUrl !== "string" || checkoutUrl.trim() === "") {
          throw new Error("No se recibió una URL de checkout válida. Por favor, intenta nuevamente.");
        }

        // 6. Redirigir al usuario a la URL de checkout
        window.location.href = checkoutUrl;
      } catch (error: unknown) {
        // NO llamar handleError aquí porque lanza errores que causan re-renders infinitos
        // Mostrar error al usuario de forma amigable
        const errorMessage = error instanceof Error ? error.message : "Ocurrió un error al procesar el pago. Por favor, intenta nuevamente.";
        alert(errorMessage);
      }
    },
    [taxesWidgets.widgetStates, findWidgetByPlate, validateTaxData, getUserProfile, getToken, generateCheckout, isGuestMode]
  );

  // ===== FUNCIONES AUXILIARES PARA messagesWithWidgets =====

  /**
   * Crea un handler de lookup para un widget específico
   */
  const createLookupHandler = useCallback((widgetId: string, taxesWidgetsInstance: typeof taxesWidgets) => {
    return (placa: string) => taxesWidgetsInstance.handleLookup(widgetId, placa);
  }, []);

  /**
   * Crea un handler de reset para un widget específico
   */
  const createResetHandler = useCallback((widgetId: string, taxesWidgetsInstance: typeof taxesWidgets) => {
    return () => taxesWidgetsInstance.handleReset(widgetId);
  }, []);

  /**
   * Crea un handler de toggle departamental para un widget específico
   */
  const createToggleDepHandler = useCallback((widgetId: string, taxesWidgetsInstance: typeof taxesWidgets) => {
    return (id: string) => taxesWidgetsInstance.handleToggleDep(widgetId, id);
  }, []);

  /**
   * Crea un handler de toggle municipales para un widget específico
   */
  const createToggleMunicipalesHandler = useCallback((widgetId: string, taxesWidgetsInstance: typeof taxesWidgets) => {
    return () => taxesWidgetsInstance.handleToggleMunicipales(widgetId);
  }, []);

  /**
   * Crea un handler de checkout que envuelve la función async para cumplir con el tipo void
   */
  const createCheckoutHandler = useCallback((
    handleTaxesCheckout: (payload: TaxesCheckoutPayload) => Promise<void>
  ) => {
    return (payload: TaxesCheckoutPayload): void => {
      handleTaxesCheckout(payload).catch((error) => {
        // El error ya se maneja dentro de handleTaxesCheckout
        console.error('Error en checkout:', error);
      });
    };
  }, []);

  /**
   * Crea las props del widget de impuestos
   * Usa funciones helper para evitar anidación profunda
   */
  const createTaxesWidgetProps = useCallback((
    widgetId: string,
    widgetState: ReturnType<typeof taxesWidgets.getWidgetState>,
    isCheckoutLoading: boolean,
    handleTaxesCheckout: (payload: TaxesCheckoutPayload) => Promise<void>
  ): TaxesWidgetProps => {
    return {
      mode: widgetState.mode ?? "input",
      statusText: widgetState.statusText ?? "Ingresa tu placa para consultar.",
      logoUrl: widgetState.logoUrl ?? "/imgs/logosolo.svg",
      resultado: widgetState.resultado,
      isCheckoutLoading: isCheckoutLoading,
      onLookup: createLookupHandler(widgetId, taxesWidgets),
      onReset: createResetHandler(widgetId, taxesWidgets),
      onToggleDep: createToggleDepHandler(widgetId, taxesWidgets),
      onToggleMunicipales: createToggleMunicipalesHandler(widgetId, taxesWidgets),
      onCheckout: createCheckoutHandler(handleTaxesCheckout),
    };
  }, [taxesWidgets, createLookupHandler, createResetHandler, createToggleDepHandler, createToggleMunicipalesHandler, createCheckoutHandler]);

  /**
   * Actualiza un widget individual
   */
  const updateSingleWidget = useCallback((
    widget: { id: string; type: string; props?: TaxesWidgetProps },
    isCheckoutLoading: boolean,
    handleTaxesCheckout: (payload: TaxesCheckoutPayload) => Promise<void>
  ): TaxesWidgetDescriptor | { id: string; type: string; props?: TaxesWidgetProps } => {
    if (widget.type !== "taxes-widget") {
      return widget;
    }

    const widgetState = taxesWidgets.getWidgetState(widget.id);
    const widgetProps = createTaxesWidgetProps(
      widget.id,
      widgetState,
      isCheckoutLoading,
      handleTaxesCheckout
    );
    return {
      id: widget.id,
      type: "taxes-widget" as const,
      props: widgetProps,
    };
  }, [createTaxesWidgetProps, taxesWidgets]);

  /**
   * Procesa un mensaje individual
   */
  const processMessage = useCallback((
    message: ChatMessage,
    allMessages: ChatMessage[],
    isCheckoutLoading: boolean,
    handleTaxesCheckout: (payload: TaxesCheckoutPayload) => Promise<void>,
    processAssistantResponse: (message: ChatMessage, allMessages: ChatMessage[]) => ChatMessage
  ): ChatMessage => {
    // Si el mensaje tiene widgets, actualizarlos
    if (message.widgets && message.widgets.length > 0) {
      const updatedWidgets = message.widgets
        .map((widget) => updateSingleWidget(widget, isCheckoutLoading, handleTaxesCheckout))
        .filter((widget): widget is TaxesWidgetDescriptor => widget.type === "taxes-widget");
      return {
        ...message,
        widgets: updatedWidgets,
      };
    }

    // Si es un mensaje del asistente sin widgets, verificar si necesita agregar widgets
    if (message.role === "assistant" && !message.widgets && !processedMessagesRef.current.has(message.id)) {
      processedMessagesRef.current.add(message.id);
      return processAssistantResponse(message, allMessages);
    }

    return message;
  }, [updateSingleWidget]);

  /**
   * Actualiza los mensajes con los estados de los widgets y detecta si necesita agregar widgets
   */
  const messagesWithWidgets = useMemo(() => {
    return messages.map((message: ChatMessage) => 
      processMessage(
        message,
        messages,
        isCheckoutLoading,
        handleTaxesCheckout,
        processAssistantResponse
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, handleTaxesCheckout, processAssistantResponse, taxesWidgets.widgetStates, isCheckoutLoading, processMessage]); // Incluir widgetStates y isCheckoutLoading para reaccionar a cambios

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logger.error("Error en AIChatPage", error, {
          component: "AIChatPage",
          action: "error-boundary",
          errorInfo,
        });
      }}
    >
      <>
        <Navbar
        title="Sofi IA"
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={true}
        onBack={() => router.back()}
        onRefresh={handleRefreshChat}
      />
      <div className={styles.chatPage}>
        <ScrollPanel className={styles.messagesPanel}>
            {messages.length === 0 && !isRestoringHistory && (
              <>
                <Greeting />
                <SuggestedActions
                  onSelect={handleSuggestion}
                  disabled={isTyping}
                />
              </>
            )}

            {isRestoringHistory && (
              <div className={styles.loadingContainer}>
                <i className={`pi pi-spin pi-spinner ${styles.loadingSpinner}`} aria-hidden="true" />
                <span className={styles.loadingText}>Recuperando conversación...</span>
              </div>
            )}

            {messagesWithWidgets.map((message: ChatMessage) => (
              <MessageItem key={message.id} message={message} />
            ))}

            <AnimatePresence mode="wait">
              {isTyping && <ThinkingMessage key="thinking" />}
            </AnimatePresence>

            <div ref={messagesEndRef} />
        </ScrollPanel>

      
      </div>
      <ChatInput
          value={input}
          onChange={handleInputChange}
          onSend={handleSend}
          onKeyDown={handleKeyDown}
          disabled={isTyping}
          inputRef={inputRef}
        />
      </>
    </ErrorBoundary>
  );
};
