import React from "react";
import styles from "./ValidityDate.module.scss";

interface ValidityDateProps {
  title: string;
  date: string;
  status?: 'active' | 'expired' | 'no-date' | 'pending' | 'warning';
  type?: 'vehicle' | 'property';
  /**
   * @deprecated Esta prop ya no tiene efecto. Todos los años se muestran con scroll horizontal.
   */
  showAllYears?: boolean;
}

const ValidityDate: React.FC<ValidityDateProps> = ({ 
  title, 
  date, 
  status = 'active',
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  type = 'vehicle',
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  showAllYears = false // @deprecated - ya no tiene efecto, todos se muestran con scroll horizontal
}) => {
  const formatDate = (date: string) => {
    if (!date) {
      return 'Añadir fecha';
    }
    
    // Limpiar cualquier "Vig" o "Vig." que pueda venir al inicio
    let cleanDate = date.trim();
    if (cleanDate.startsWith('Vig ')) {
      cleanDate = cleanDate.substring(4).trim();
    } else if (cleanDate.startsWith('Vig. ')) {
      cleanDate = cleanDate.substring(5).trim();
    }
    
    // ✨ Si es "Paz y Salvo", mostrarlo directamente
    if (cleanDate === 'Paz y Salvo' || cleanDate.toLowerCase() === 'paz y salvo') {
      return 'Vig. Paz y Salvo';
    }
    
    // ✨ Si la fecha contiene solo años separados por comas (ej: "2025, 2024, 2023"), formatear como "Vig. 2025, 2024, ..."
    // ✨ Se muestran todos los años en una línea con scroll horizontal
    if (cleanDate.includes(',') && !cleanDate.includes('-')) {
      // Verificar que sean solo números y comas/espacios
      const isValidYearList = /^[\d\s,]+$/.test(cleanDate);
      if (isValidYearList) {
        // Separar los años por comas y limpiar espacios
        const years = cleanDate.split(',').map(year => year.trim()).filter(Boolean);
        // Mostrar todos los años - el scroll horizontal permite ver los demás
        return `Vig. ${years.join(', ')}`;
      }
    }
    
    // Parsear la fecha manualmente para evitar problemas de zona horaria
    // Formato esperado: YYYY-MM-DD
    const [year, month, day] = cleanDate.split('-').map(Number);
    
    // Si no es una fecha válida (no tiene 3 partes), retornar el string original con "Vig." si no lo tiene
    if (isNaN(year) || isNaN(month) || isNaN(day)) {
      return cleanDate.startsWith('Vig. ') ? cleanDate : `Vig. ${cleanDate}`;
    }
    
    // Crear fecha en zona local para evitar problemas de UTC
    const dateObj = new Date(year, month - 1, day);
    
    const formattedDate = dateObj.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    
    return `Vig. ${formattedDate}`;
  };

  const formattedDate = formatDate(date);
  
  /**
   * Obtiene la clase CSS correspondiente al estado de la validez
   */
  const getStatusClassName = (): string => {
    if (status === 'no-date') {
      return styles.noDate;
    }
    if (status === 'warning') {
      return styles.warning;
    }
    return styles[status] ?? '';
  };
  
  return (
    <div className={styles.container}>
      <p className={styles.title}>{title}</p>
      <p className={`${styles.date} ${getStatusClassName()}`}>
        {formattedDate}
      </p>
    </div>
  );
};

export default ValidityDate;
