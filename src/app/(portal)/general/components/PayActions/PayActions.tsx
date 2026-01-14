"use client";

import React, { useMemo, useState } from "react";
import styles from "./PayActions.module.scss";
import { useDispatch, useSelector } from "react-redux";
import { addItem, selectCartItems, CartItemSummary, MunicipalInformationData } from "@/store/cart/cartSlice";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/contexts/ToastProvider";
import LoadingVehiclesDialog from "@/app/(portal)/general/validities/vehicle-payments/components/LoadingVehiclesDialog";
import { saveEphemeralVehiclesData } from "@/utils/ephemeralVehiclesStorage";
import type { VehicleData } from "@/types/validity.types";
import type { ValidityCacheEntry } from "@/utils/validityCache";

export type PayItemInput = {
  id: string;
  name: string;
  price: number;
  category: "vehicle" | "document";
  entityType?: "vehicle" | "property";
  entityId?: string;
  validityId?: string;
  date?: string | null;
  // Datos adicionales para Tran. Municipal
  municipalInformation?: MunicipalInformationData[];
  idParametro?: number;
  idCliente?: number;
  department?: string;
  plate?: string;
  // ✨ NUEVO: Información adicional del vehículo para vehículos efímeros
  municipality?: string; // Municipio del vehículo
  make?: string; // Marca del vehículo
  model?: string; // Modelo/año del vehículo
  type?: string; // Tipo/clase del vehículo
  displacement?: string; // Cilindrada del vehículo
};

export interface PayActionsProps {
  selectedItems: PayItemInput[];
  addLabel?: string;
  payLabel?: string;
  redirectToCartOnPay?: boolean;
  addDisabled?: boolean;
  payDisabled?: boolean;
  onAfterAdd?: (addedCount: number) => void;
  // ✨ NUEVO: Información sobre vehículos que están cargando deudas
  loadingVehicles?: Array<{ plate: string; department: string }>;
  // ✨ NUEVO: Estado de selección para guardar antes de navegar al carrito
  selected?: Record<string, boolean>;
  // ✨ NUEVO: Datos de vehículos efímeros para persistir en modo invitado
  ephemeralVehicles?: VehicleData[];
  ephemeralDebts?: Map<string, ValidityCacheEntry>;
  hiddenSavedVehicles?: Set<string>;
  newlyCreatedSavedVehicles?: Set<string>;
}

const PayActions: React.FC<PayActionsProps> = ({
  selectedItems,
  addLabel = "Añadir",
  payLabel = "Pagar",
  redirectToCartOnPay = true,
  addDisabled,
  payDisabled,
  onAfterAdd,
  loadingVehicles = [],
  selected,
  ephemeralVehicles,
  ephemeralDebts,
  hiddenSavedVehicles,
  newlyCreatedSavedVehicles,
}) => {
  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const cartItems = useSelector(selectCartItems);
  const [adding, setAdding] = useState(false);
  const [showLoadingDialog, setShowLoadingDialog] = useState(false);
  const { show } = useToast();
  
  // ✨ Detectar modo invitado para preservar el parámetro
  const isGuestMode = searchParams.get('mode') === 'guest';

  const itemsToAdd = useMemo(() => selectedItems ?? [], [selectedItems]);

  const existsInCart = (id: string) => !!cartItems?.some((it) => it.id === id);

  const addSelected = (silent?: boolean) => {
    setAdding(true);
    let addedCount = 0;
    itemsToAdd.forEach((it) => {
      if (!existsInCart(it.id)) {
        // Convertir PayItemInput a CartItemSummary
        const cartItem: CartItemSummary = {
          id: it.id,
          name: it.name,
          price: it.price,
          category: it.category,
          entityType: it.entityType,
          entityId: it.entityId,
          validityId: it.validityId,
          date: it.date,
          municipalInformation: it.municipalInformation,
          idParametro: it.idParametro,
          idCliente: it.idCliente,
          department: it.department,
          plate: it.plate,
          // ✨ NUEVO: Pasar información completa del vehículo
          municipality: it.municipality,
          make: it.make,
          model: it.model,
          type: it.type,
          displacement: it.displacement,
        };
        dispatch(addItem(cartItem));
        addedCount += 1;
      }
    });
    setAdding(false);
    onAfterAdd?.(addedCount);
    if (!silent) {
      if (addedCount > 0) {
        show({ severity: "success", summary: "Añadido al carrito", detail: `${addedCount} elemento${addedCount > 1 ? 's' : ''} añadido${addedCount > 1 ? 's' : ''}` });
      } else {
        show({ severity: "info", summary: "Sin cambios", detail: "Los elementos ya están en el carrito" });
      }
    }
  };

  const handleAdd = () => {
    addSelected(false); // con toast, sin redirección
  };

  const handlePay = () => {
    // ✨ Verificar si hay vehículos cargando antes de continuar
    if (loadingVehicles && loadingVehicles.length > 0) {
      setShowLoadingDialog(true);
      return;
    }

    // Si no hay vehículos cargando, continuar con el flujo normal
    proceedWithPayment();
  };

  const proceedWithPayment = () => {
    addSelected(true); // sin toast
    
    // ✨ Guardar selección en sessionStorage antes de navegar al carrito
    // Esto permite restaurar la selección cuando el usuario retrocede
    if (selected && globalThis.window !== undefined) {
      try {
        sessionStorage.setItem('vehiclePayments_selection', JSON.stringify(selected));
        
        // ✨ NUEVO: Guardar vehículos efímeros y deudas (SOLO en modo invitado)
        if (isGuestMode && ephemeralVehicles && ephemeralDebts) {
          saveEphemeralVehiclesData({
            ephemeralVehicles,
            ephemeralDebts: Array.from(ephemeralDebts.entries()),
            hiddenSavedVehicles: hiddenSavedVehicles ? Array.from(hiddenSavedVehicles) : [],
            newlyCreatedSavedVehicles: newlyCreatedSavedVehicles ? Array.from(newlyCreatedSavedVehicles) : [],
          });
        }
      } catch (error) {
        console.warn('⚠️ [PayActions.proceedWithPayment] Error al guardar selección:', error);
      }
    }
    
    // Redirigir a /cart/payment-method después de agregar los items
    if (redirectToCartOnPay) {
      // ✨ Preservar el parámetro mode=guest si está presente
      const guestParam = isGuestMode ? '?mode=guest' : '';
      // Usar setTimeout para asegurar que los items se agreguen al store antes de redirigir
      setTimeout(() => {
        router.push(`/cart/payment-method${guestParam}`);
      }, 0);
    }
  };

  const handleConfirmLoadingDialog = () => {
    setShowLoadingDialog(false);
    // Continuar con el pago aunque haya vehículos cargando
    // Solo se procesarán los vehículos que ya tienen datos disponibles
    proceedWithPayment();
  };

  const handleCancelLoadingDialog = () => {
    setShowLoadingDialog(false);
    // No hacer nada, dejar que sigan cargando normalmente
  };

  return (
    <>
      <div className={styles.container}>
        <button type="button" className="p-button p-button-secondary" aria-label={addLabel} onClick={handleAdd} disabled={!!addDisabled || adding}>
          <span>{adding ? "Añadiendo…" : addLabel}</span>
          <i className={`pi pi-shopping-cart ${styles.cartRightIcon}`} aria-hidden="true" />
        </button>
        <button type="button" className="p-button p-button-primary" aria-label={payLabel} onClick={handlePay} disabled={!!payDisabled || adding}>
          <span>{payLabel}</span>
        </button>
      </div>

      {/* ✨ Modal para vehículos cargando */}
      {loadingVehicles && loadingVehicles.length > 0 && (
        <LoadingVehiclesDialog
          visible={showLoadingDialog}
          onHide={handleCancelLoadingDialog}
          onConfirm={handleConfirmLoadingDialog}
          loadingVehicles={loadingVehicles}
        />
      )}
    </>
  );
};

export default PayActions;


