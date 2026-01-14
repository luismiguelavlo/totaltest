/**
 * Utilidades para manejo de fechas de eventos
 * Ubicado en @app/lib/utils/ siguiendo la arquitectura del proyecto
 */

/**
 * Convierte una fecha en formato "04 MAR 2025 6:30 PM" a un objeto Date
 * @param dateLabel - Fecha en formato "DD MMM YYYY H:MM AM/PM"
 * @returns Date object o null si no se puede parsear
 */
export const parseEventDate = (dateLabel: string): Date | null => {
  try {
    // Mapeo directo de meses a números
    const monthMap: { [key: string]: number } = {
      ENE: 1,
      FEB: 2,
      MAR: 3,
      ABR: 4,
      MAY: 5,
      JUN: 6,
      JUL: 7,
      AGO: 8,
      SEP: 9,
      OCT: 10,
      NOV: 11,
      DIC: 12,
    };

    // Extraer componentes de la fecha: "04 MAR 2025 6:30 PM"
    const parts = dateLabel.split(' ');
    if (parts.length !== 5) {
      return null;
    }

    const dayStr = parts[0];
    const monthStr = parts[1];
    const yearStr = parts[2];
    const timeStr = `${parts[3]} ${parts[4]}`; // "6:30 PM"

    // Validar día
    const day = parseInt(dayStr);
    if (isNaN(day) || day < 1 || day > 31) {
      return null;
    }

    // Validar mes
    const month = monthMap[monthStr];
    if (!month) {
      return null;
    }

    // Validar año
    const year = parseInt(yearStr);
    if (isNaN(year) || year < 1900 || year > 2100) {
      return null;
    }

    // Validar y convertir hora
    const [timePart, period] = timeStr.split(' ');
    if (!timePart || !period || !['AM', 'PM'].includes(period)) {
      return null;
    }

    const [hoursStr, minutesStr] = timePart.split(':');
    const hours = parseInt(hoursStr);
    const minutes = parseInt(minutesStr);

    if (isNaN(hours) || isNaN(minutes) || hours < 1 || hours > 12 || minutes < 0 || minutes > 59) {
      return null;
    }

    // Convertir hora de 12h a 24h
    let hour24 = hours;
    if (period === 'PM' && hours !== 12) {
      hour24 = hours + 12;
    } else if (period === 'AM' && hours === 12) {
      hour24 = 0;
    }

    // Crear fecha en formato ISO estándar
    const dateString = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}T${hour24
      .toString()
      .padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`;
    const date = new Date(dateString);

    // Validar que la fecha creada es válida
    if (isNaN(date.getTime())) {
      return null;
    }

    return date;
  } catch (error) {
    return null;
  }
};

/**
 * Verifica si un evento está vencido comparando con la fecha actual
 * @param dateLabel - Fecha del evento en formato "DD MMM YYYY H:MM AM/PM"
 * @returns true si el evento está vencido, false si no
 */
export const isEventExpired = (dateLabel: string): boolean => {
  const eventDate = parseEventDate(dateLabel);
  if (!eventDate) return false;

  const now = new Date();
  return eventDate < now;
};
