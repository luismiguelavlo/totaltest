import React from "react";
import styles from "./PaymentInfo.module.scss";

interface PaymentInfoProps {
  name: string;
  validity?: string; 
}

/**
 * Formatea una fecha en formato YYYY-MM-DD a "Vig. YYYY"
 * @param dateString - Fecha en formato YYYY-MM-DD
 * @returns String formateado como "Vig. YYYY" o la fecha original si no es válida
 */
const formatValidity = (dateString?: string): string => {
  if (!dateString) return "";
  
  try {
    // Intentar parsear la fecha
    const date = new Date(dateString);
    const year = date.getFullYear();
    
    // Validar que la fecha sea válida
    if (isNaN(date.getTime())) {
      return dateString;
    }
    
    return `Vig. ${year}`;
  } catch {
    return dateString;
  }
};

const PaymentInfo: React.FC<PaymentInfoProps> = ({ name, validity }) => {
  const formattedValidity = formatValidity(validity);

  return (
    <div className={styles.container}>
      <h4 className={styles.name}>{name}</h4>
      <p className={styles.validity}>{formattedValidity}</p>
    </div>
  );
};

export { PaymentInfo };
