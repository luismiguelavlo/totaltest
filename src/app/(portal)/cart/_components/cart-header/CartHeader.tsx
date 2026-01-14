import React from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";

interface CartHeaderProps {
  selectedCount: number;
  hasSelectedPayments: boolean;
}

export const CartHeader: React.FC<CartHeaderProps> = ({ 
  selectedCount, 
  hasSelectedPayments 
}) => {
  const router = useRouter();


  const getTitle = () => {
    return "Mi carrito";
  };

  const handleBack = () => {
    // Usar router.back() para volver a la vista anterior
    // El historial del navegador preservará automáticamente el parámetro ?mode=guest
    // si la página anterior lo tenía en el historial
    router.back();
  };

  return (
    <Navbar
      showTitle={true}
      showButtonBack={true}
      showButtonRight={false}
      showMenu={false}
      showCalendar={false}
      showShoppingCart={false}
      showInfo={false}
      showRefresh={false}
      title={getTitle()}
      onBack={handleBack}
    />
  );
};
