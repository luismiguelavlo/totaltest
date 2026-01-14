import { useMemo } from 'react';
import { Payment } from '@/types/cart.types';

interface UseCartValidationProps {
  vehiclePayments: Payment[];
  documentPayments: Payment[];
}

export const useCartValidation = ({ 
  vehiclePayments, 
  documentPayments 
}: UseCartValidationProps) => {
  // Verificar si hay pagos seleccionados
  const hasSelectedPayments = useMemo(() => {
    const allPayments = [...vehiclePayments, ...documentPayments];
    return allPayments.some(payment => payment.isSelected);
  }, [vehiclePayments, documentPayments]);

  // Contar elementos seleccionados
  const selectedCount = useMemo(() => {
    const allPayments = [...vehiclePayments, ...documentPayments];
    return allPayments.filter(payment => payment.isSelected).length;
  }, [vehiclePayments, documentPayments]);

  // Verificar si hay pagos con estado de advertencia
  const hasWarningPayments = useMemo(() => {
    const allPayments = [...vehiclePayments, ...documentPayments];
    return allPayments.some(payment => payment.status === 'warning');
  }, [vehiclePayments, documentPayments]);

  // Verificar si hay pagos vencidos
  const hasExpiredPayments = useMemo(() => {
    const allPayments = [...vehiclePayments, ...documentPayments];
    return allPayments.some(payment => 
      payment.daysRemaining !== undefined && payment.daysRemaining <= 0
    );
  }, [vehiclePayments, documentPayments]);

  // Obtener pagos seleccionados
  const selectedPayments = useMemo(() => {
    const allPayments = [...vehiclePayments, ...documentPayments];
    return allPayments.filter(payment => payment.isSelected);
  }, [vehiclePayments, documentPayments]);

  // Obtener pagos con advertencia
  const warningPayments = useMemo(() => {
    const allPayments = [...vehiclePayments, ...documentPayments];
    return allPayments.filter(payment => payment.status === 'warning');
  }, [vehiclePayments, documentPayments]);

  return {
    hasSelectedPayments,
    selectedCount,
    hasWarningPayments,
    hasExpiredPayments,
    selectedPayments,
    warningPayments
  };
};
