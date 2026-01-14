/**
 * Configuración de locale en español para PrimeReact
 *
 * Este archivo exporta la configuración de localización en español
 * para componentes de PrimeReact como Calendar, DatePicker, etc.
 */

import { addLocale, locale } from 'primereact/api';

// Configuración de locale en español para PrimeReact
const spanishLocaleConfig = {
  firstDayOfWeek: 1, // Lunes como primer día de la semana
  dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  dayNamesMin: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
  monthNames: [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ],
  monthNamesShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
  today: 'Hoy',
  clear: 'Limpiar',
  weekHeader: 'Sem',
};

// Registrar el locale en español
addLocale('es', spanishLocaleConfig);

// Establecer el locale globalmente a español
locale('es');

// Exportar el string 'es' para usar en componentes si es necesario
export const spanishLocale = 'es';
