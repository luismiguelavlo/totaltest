"use client";

import React, { useEffect, useCallback } from "react";
import { CartHeader } from "./_components/cart-header/CartHeader";
import { CartContent } from "./_components/cart-content/CartContent";
import { PaymentSummary } from "./_components/PaymentSummary/PaymentSummary";
import { useCartFromRedux } from "@/hooks";
import { useDispatch, useSelector } from "react-redux";
import { removeItem, selectCartItems } from "@/store/cart/cartSlice";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";
import styles from "./page.module.scss";

const CartPage: React.FC = React.memo(function CartPage() {
  const dispatch = useDispatch();
  const items = useSelector(selectCartItems);
  
  // ✨ Limpiar duplicados al cargar la página
  // Para items de "Tran. Municipal" de vehículos efímeros, detectar duplicados por placa + departamento
  useEffect(() => {
    if (items.length === 0) return;
    
    const seenStableKeys = new Map<string, string>(); // Map<stableKey, itemId> - para mantener el primero
    const duplicatesToRemove: string[] = [];
    
    items.forEach((item) => {
      // Solo verificar duplicados para "Tran. Municipal" de vehículos efímeros
      if (item.name === "Tran. Municipal" && item.plate && item.department) {
        // Crear clave estable basada en placa + departamento + título
        const stableKey = `${item.plate.toUpperCase()}:${item.department}:${item.name}`;
        
        if (seenStableKeys.has(stableKey)) {
          // Ya existe un item con esta clave estable, marcar este como duplicado
          duplicatesToRemove.push(item.id);
        } else {
          // Primera vez que vemos esta clave, guardarla
          seenStableKeys.set(stableKey, item.id);
        }
      }
      // Para otros items, la validación por ID en addItem es suficiente
    });
    
    // Remover duplicados encontrados
    if (duplicatesToRemove.length > 0) {
      duplicatesToRemove.forEach((id) => {
        dispatch(removeItem(id));
      });
    }
  }, [items, dispatch]);
  const {
    vehicle,
    document,
    vehiclePayments,
    vehiclesWithPayments,
    documentPayments,
    total,
    selectedCount,
    hasSelectedPayments,
    handleVehiclePaymentSelect,
    handleDocumentPaymentSelect,
    handlePaymentMethod
  } = useCartFromRedux();

  const handleRemoveVehicle = useCallback((itemIds: string[]) => {
    // Remover solo los items específicos del vehículo (por sus IDs)
    itemIds.forEach((itemId) => {
      dispatch(removeItem(itemId));
    });
  }, [dispatch]);

  const handleRemoveDocument = useCallback(() => {
    // remover todos los items categoría document
    items.filter(it => it.category !== "vehicle").forEach(it => dispatch(removeItem(it.id)));
  }, [items, dispatch]);

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logger.error("Error en CartPage", error, {
          component: "CartPage",
          action: "error-boundary",
          errorInfo,
        });
      }}
    >
      <div className={styles.cartMain}>
        <CartHeader 
          selectedCount={selectedCount}
          hasSelectedPayments={hasSelectedPayments}
        />
        <div className="main-container-flex">
          <CartContent
            vehicle={vehicle}
            document={document}
            vehiclePayments={vehiclePayments}
            vehiclesWithPayments={vehiclesWithPayments}
            documentPayments={documentPayments}
            onVehiclePaymentSelect={handleVehiclePaymentSelect}
            onDocumentPaymentSelect={handleDocumentPaymentSelect}
            onRemoveVehicle={handleRemoveVehicle}
            onRemoveDocument={handleRemoveDocument}
          />
        </div>
        <PaymentSummary
          total={total}
          onPaymentMethod={handlePaymentMethod}
          hasItems={items.length > 0}
        />
      </div>
    </ErrorBoundary>
  );
});

CartPage.displayName = "CartPage";

export default CartPage;