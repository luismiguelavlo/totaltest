/**
 * Credit Card Types
 *
 * Simple types for credit card maquetación
 * 
 * @module CreditCardTypes
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

// ===== BASIC TYPES =====

export type CardType = "visa" | "mastercard" | null;
export type CardBrand = "visa" | "mastercard";
type CardCategory = "credit" | "debit";

// ===== FORM DATA =====

export interface CreditCardFormData {
  cardNumber: string;
  firstName: string;
  lastName: string;
  expiryDate: string;
  cvv: string;
}

// ===== CREDIT CARD =====

export interface CreditCard {
  id: string;
  type: CardCategory;
  brand: CardBrand;
  lastFourDigits: string;
  cardholderName: string;
  cardNumber: string;
  expiryDate: string;
  createdAt: string;
  updatedAt: string;
}
