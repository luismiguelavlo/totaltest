/**
 * Lazy loaded PrimeReact components
 * 
 * Estos componentes se cargan solo cuando se necesitan,
 * reduciendo el bundle inicial de la aplicación.
 * 
 * ✅ OPTIMIZADO: Lazy loading para mejorar performance
 */

import dynamic from "next/dynamic";

// Componentes pesados que se cargan solo cuando se necesitan
export const Dialog = dynamic(
  () => import("primereact/dialog").then((mod) => ({ default: mod.Dialog })),
  {
    ssr: false,
    loading: () => null, // No mostrar loading para modales
  }
);

export const Calendar = dynamic(
  () => import("primereact/calendar").then((mod) => ({ default: mod.Calendar })),
  {
    ssr: false,
    loading: () => null,
  }
);

export const Dropdown = dynamic(
  () => import("primereact/dropdown").then((mod) => ({ default: mod.Dropdown })),
  {
    ssr: false,
    loading: () => null,
  }
);

export const InputText = dynamic(
  () => import("primereact/inputtext").then((mod) => ({ default: mod.InputText })),
  {
    ssr: false,
    loading: () => null,
  }
);

export const InputSwitch = dynamic(
  () => import("primereact/inputswitch").then((mod) => ({ default: mod.InputSwitch })),
  {
    ssr: false,
    loading: () => null,
  }
);

export const Button = dynamic(
  () => import("primereact/button").then((mod) => ({ default: mod.Button })),
  {
    ssr: false,
    loading: () => null,
  }
);

// Componentes más ligeros pueden quedarse como imports normales
// pero si se usan mucho, también se pueden lazy load












