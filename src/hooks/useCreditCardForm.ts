/**
 * Custom Hook for Credit Card Form Management
 *
 * This hook provides functionality for managing credit card form state,
 * validation, and real-time card type detection. It integrates with
 * React Hook Form and Zod validation to provide a complete form
 * management solution for credit card data.
 *
 * @module useCreditCardForm
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  CreditCardFormData, 
  CardType 
} from "../types/credit-card.types";
import { 
  getCardType, 
  getCardBrandText 
} from "../helpers/credit-card.utils";
import { creditCardSchema } from "../schemas/credit-card.schema";

/**
 * Props for the useCreditCardForm hook
 */
interface UseCreditCardFormProps {
  /** Default values for the form fields */
  defaultValues?: Partial<CreditCardFormData>;
  /** Callback function called when card type changes */
  onCardTypeChange?: (cardType: CardType, cardBrand: string) => void;
}

/**
 * Hook for managing credit card form state and validation
 *
 * This hook encapsulates the logic for managing credit card form data,
 * including real-time validation, card type detection, and form state
 * management. It provides a clean interface for components to interact
 * with credit card form functionality.
 *
 * The hook follows React best practices by:
 * - Providing a clean API for form management
 * - Using React Hook Form for efficient form state management
 * - Integrating with Zod for robust validation
 * - Providing real-time card type detection
 * - Managing card flip animation state
 * - Maintaining separation of concerns
 *
 * @param props - Hook configuration options
 * @returns Object containing form methods, watched values, and card state
 *
 * @example
 * ```typescript
 * // Basic usage in a component
 * const MyComponent = () => {
 *   const {
 *     control,
 *     handleSubmit,
 *     errors,
 *     isValid,
 *     watchedCardNumber,
 *     cardType,
 *     cardBrand,
 *     isCardFlipped
 *   } = useCreditCardForm();
 *
 *   const onSubmit = (data: CreditCardFormData) => {
 *     console.log("Form data:", data);
 *   };
 *
 *   return (
 *     <form onSubmit={handleSubmit(onSubmit)}>
 *       <Controller
 *         name="cardNumber"
 *         control={control}
 *         render={({ field }) => (
 *           <InputText {...field} placeholder="Card Number" />
 *         )}
 *       />
 *       {errors.cardNumber && <span>{errors.cardNumber.message}</span>}
 *       
 *       <button type="submit" disabled={!isValid}>
 *         Submit
 *       </button>
 *     </form>
 *   );
 * };
 * ```
 *
 * @example
 * ```typescript
 * // Usage with default values and card type change callback
 * const EditCardComponent = () => {
 *   const {
 *     control,
 *     handleSubmit,
 *     cardType,
 *     cardBrand
 *   } = useCreditCardForm({
 *     defaultValues: {
 *       cardNumber: "4111111111111111",
 *       firstName: "John",
 *       lastName: "Doe",
 *       expiryDate: "12/25",
 *       cvv: "123"
 *     },
 *     onCardTypeChange: (type, brand) => {
 *       console.log(`Card type changed to: ${type}, brand: ${brand}`);
 *     }
 *   });
 *
 *   // Component implementation...
 * };
 * ```
 */
export const useCreditCardForm = ({ 
  defaultValues = {}, 
  onCardTypeChange 
}: UseCreditCardFormProps = {}) => {
  // ===== STATE =====
  const [cardType, setCardType] = useState<CardType>(null);
  const [cardBrand, setCardBrand] = useState<string>("");
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  // ===== FORM SETUP =====
  const form = useForm<CreditCardFormData>({
    resolver: zodResolver(creditCardSchema),
    mode: "onChange",
    defaultValues: {
      cardNumber: "",
      firstName: "",
      lastName: "",
      expiryDate: "",
      cvv: "",
      ...defaultValues,
    },
  });

  const { 
    control, 
    handleSubmit, 
    watch, 
    formState: { errors, isValid }, 
    reset 
  } = form;

  // ===== WATCHED VALUES =====
  const watchedCardNumber = watch("cardNumber");
  const watchedFirstName = watch("firstName");
  const watchedLastName = watch("lastName");
  const watchedExpiryDate = watch("expiryDate");
  const watchedCvv = watch("cvv");

  // ===== EFFECTS =====

  /**
   * Detects card type and brand when card number changes
   */
  useEffect(() => {
    if (watchedCardNumber && watchedCardNumber.length >= 6) {
      const detectedType = getCardType(watchedCardNumber);
      const detectedBrand = detectedType ? getCardBrandText(detectedType) : "";
      
      setCardType(detectedType);
      setCardBrand(detectedBrand);
      
      if (onCardTypeChange) {
        onCardTypeChange(detectedType, detectedBrand);
      }
    } else {
      setCardType(null);
      setCardBrand("");
      
      if (onCardTypeChange) {
        onCardTypeChange(null, "");
      }
    }
  }, [watchedCardNumber, onCardTypeChange]);

  /**
   * Manages card flip animation when CVV is entered
   */
  useEffect(() => {
    if (watchedCvv && watchedCvv.length > 0 && watchedCvv !== "***") {
      setIsCardFlipped(true);
    } else {
      setIsCardFlipped(false);
    }
  }, [watchedCvv]);

  // ===== RETURN VALUE =====
  return {
    // Form methods
    control,
    handleSubmit,
    watch,
    errors,
    isValid,
    reset,
    
    // Watched values
    watchedCardNumber,
    watchedFirstName,
    watchedLastName,
    watchedExpiryDate,
    watchedCvv,
    
    // Card state
    cardType,
    cardBrand,
    isCardFlipped,
    
    // Setters (for manual control if needed)
    setCardType,
    setCardBrand,
    setIsCardFlipped,
  };
};
