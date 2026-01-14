/**
 * Tipos e interfaces para el chat de IA
 */

/**
 * Item de impuesto individual
 */
export interface TaxesItem {
  id: string;
  nombre: string;
  periodo?: string;
  montoFmt: string;
  fechaLimiteFmt?: string | null;
  seleccionado?: boolean;
}

/**
 * Resultado de la consulta de impuestos
 */
export interface TaxesResult {
  placa: string;
  departamentales: TaxesItem[];
  departamentalesSeleccionadas?: TaxesItem[];
  municipales: TaxesItem[];
  municipalesIncluidas?: boolean;
  totales: {
    departamental: number;
    municipal: number;
    general: number;
    departamentalFmt: string;
    municipalFmt: string;
    generalFmt: string;
  };
}

/**
 * Modo del widget de impuestos
 */
export type TaxesMode = "input" | "loading" | "error" | "results";

/**
 * Props del widget de impuestos vehiculares
 */
export interface TaxesWidgetProps {
  logoUrl?: string;
  mode: TaxesMode;
  statusText?: string;
  statusIcon?: string;
  error?: { message: string } | null;
  resultado?: TaxesResult | null;
  isCheckoutLoading?: boolean;
  onLookup?: (placa: string) => void;
  onReset?: () => void;
  onToggleDep?: (id: string) => void;
  onToggleMunicipales?: () => void;
  onCheckout?: (payload: TaxesCheckoutPayload) => void;
}

/**
 * Widget de impuestos vehiculares
 */
export interface TaxesWidgetDescriptor {
  type: "taxes-widget";
  id: string;
  props: TaxesWidgetProps;
}

/**
 * Union de todos los widgets
 */
export type ChatWidgetUnion = TaxesWidgetDescriptor;

/**
 * Payload para el checkout de impuestos
 */
export interface TaxesCheckoutPayload {
  placa: string;
  departamentalesSeleccionadas: Array<{
    id: string;
    nombre: string;
    periodo?: string;
    montoFmt: string;
    fechaLimiteFmt?: string | null;
  }>;
  municipalesIncluidas: boolean;
  totalGeneral: number;
  totalGeneralFmt: string;
}

/**
 * Mensaje del chat
 */
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isTyping?: boolean;
  /**
   * Widgets opcionales para mostrar en el mensaje del asistente
   */
  widgets?: ChatWidgetUnion[];
}

