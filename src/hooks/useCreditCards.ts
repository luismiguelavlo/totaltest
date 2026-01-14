import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { RootState, AppDispatch } from "@/store/store";
import { useErrorHandler } from "./useErrorHandler";
import { logger } from "@/utils/logger";
import { 
  setCards, 
  addCard, 
  removeCard, 
  updateCard,
  setLoading,
  setError
} from "@/store/creditCards/creditCardSlice";
import { CreditCard } from "@/types/credit-card.types";

export const useCreditCards = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { handleError } = useErrorHandler();
  
  const { cards, loading, error } = useSelector(
    (state: RootState) => state.creditCards
  );

  const createCard = useCallback((card: CreditCard) => {
    dispatch(setLoading(true));
    try {
      dispatch(addCard(card));
      dispatch(setLoading(false));
    } catch (error) {
      logger.error("Error al crear la tarjeta", error, {
        component: "useCreditCards",
        action: "createCard",
        cardId: card.id,
      });
      dispatch(setError("Error al crear la tarjeta"));
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const deleteCard = useCallback((cardId: string) => {
    dispatch(setLoading(true));
    try {
      dispatch(removeCard(cardId));
      dispatch(setLoading(false));
    } catch (error) {
      logger.error("Error al eliminar la tarjeta", error, {
        component: "useCreditCards",
        action: "deleteCard",
        cardId,
      });
      dispatch(setError("Error al eliminar la tarjeta"));
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const getCard = useCallback((cardId: string): CreditCard | null => {
    return cards.find(card => card.id === cardId) ?? null;
  }, [cards]);

  const getAllCards = useCallback((): CreditCard[] => {
    return cards;
  }, [cards]);

  const updateCardAction = useCallback((card: CreditCard) => {
    dispatch(setLoading(true));
    try {
      dispatch(updateCard(card));
      dispatch(setLoading(false));
    } catch (error) {
      logger.error("Error al actualizar la tarjeta", error, {
        component: "useCreditCards",
        action: "updateCardAction",
        cardId: card.id,
      });
      dispatch(setError("Error al actualizar la tarjeta"));
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  // Función de migración desde localStorage (solo para transición)
  const loadCardsFromStorageAction = useCallback(() => {
    // Solo cargar si no hay tarjetas en Redux y hay tarjetas en localStorage
    if (cards.length === 0) {
      try {
        const savedCards = JSON.parse(localStorage.getItem("creditCards") ?? "[]");
        if (savedCards.length > 0) {
          dispatch(setCards(savedCards));
          // Limpiar localStorage después de migrar
          localStorage.removeItem("creditCards");
        }
      } catch (error) {
        handleError(error, {
          component: "useCreditCards",
          action: "loadCardsFromStorage",
          additionalData: { cardsCount: cards.length }
        });
      }
    }
  }, [dispatch, cards.length, handleError]);

  const setCardsAction = useCallback((cards: CreditCard[]) => {
    dispatch(setCards(cards));
  }, [dispatch]);

  const clearError = useCallback(() => {
    dispatch(setError(null));
  }, [dispatch]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  return {
    cards,
    loading,
    error,
    createCard,
    deleteCard,
    getCard,
    getAllCards,
    updateCard: updateCardAction,
    setCards: setCardsAction,
    loadCardsFromStorage: loadCardsFromStorageAction,
    clearError,
    handleBack,
  };
};
