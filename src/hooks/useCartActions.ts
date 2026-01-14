import { useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { setSummary, selectCartItems, CartItemSummary } from '@/store/cart/cartSlice';
import { Payment } from '@/types/cart.types';

interface UseCartActionsProps {
  vehiclePayments: Payment[];
  documentPayments: Payment[];
}

export const useCartActions = ({ 
  vehiclePayments, 
  documentPayments 
}: UseCartActionsProps) => {
  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const allCartItems = useSelector(selectCartItems);
  
  // ✨ Detectar modo invitado para preservar el parámetro
  const isGuestMode = searchParams.get('mode') === 'guest';

  // Manejar método de pago
  const handlePaymentMethod = useCallback(() => {
    const selectedVehicle = vehiclePayments.filter(p => p.isSelected);
    const selectedDocument = documentPayments.filter(p => p.isSelected);

    // Buscar los items originales del store para preservar todos los datos
    const items: CartItemSummary[] = [
      ...selectedVehicle.map(p => {
        // Buscar el item original en el store
        const originalItem = allCartItems.find(it => it.id === p.id);
        if (originalItem) {
          // Preservar todos los datos del item original
          return originalItem;
        }
        // Si no se encuentra, crear un item básico (fallback)
        return {
          id: p.id,
          name: p.name,
          price: p.price,
          category: "vehicle" as const,
        };
      }),
      ...selectedDocument.map(p => {
        // Buscar el item original en el store
        const originalItem = allCartItems.find(it => it.id === p.id);
        if (originalItem) {
          // Preservar todos los datos del item original
          return originalItem;
        }
        // Si no se encuentra, crear un item básico (fallback)
        return {
          id: p.id,
          name: p.name,
          price: p.price,
          category: "document" as const,
        };
      }),
    ];
    
    const totalSelected = items.reduce((acc, it) => acc + it.price, 0);

    dispatch(setSummary({ 
      items, 
      total: totalSelected,
      selectedPaymentMethod: null
    }));

    // ✨ Preservar el parámetro mode=guest si está presente
    const guestParam = isGuestMode ? '?mode=guest' : '';
    router.push(`/cart/payment-method${guestParam}`);
  }, [vehiclePayments, documentPayments, allCartItems, dispatch, router, isGuestMode]);

  // Manejar navegación de vuelta
  const handleGoBack = useCallback(() => {
    router.back();
  }, [router]);

  // Manejar navegación al inicio
  const handleGoHome = useCallback(() => {
    router.push("/general");
  }, [router]);

  return {
    handlePaymentMethod,
    handleGoBack,
    handleGoHome
  };
};
