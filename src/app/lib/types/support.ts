// ===== SUPPORT PAGE TYPES =====

export interface SupportItem {
  key: string;
  label: string;
  icon: string;
  iconColor: string;
  backgroundColor: string;
}

export interface PQR {
  id: string;
  fechaSolicitud: string;
  entidad: string;
  tipoTramite: string;
  detallesCaso: string;
  fechaSolucion?: string;
  // ✅ Nuevos campos de usuario
  nombres: string;
  apellidos: string;
  numeroDocumento: string;
  email: string;
  telefono: string;
  // ✅ Campo de respuesta (solo para solucionadas)
  respuesta?: string;
}

export type SupportPageMode = "simple" | "pqr" | "pqr-detail";

// ===== COMPONENT PROPS =====

export interface BaseSupportPageProps {
  title: string;
  showBackButton?: boolean;
  onBack?: () => void;
  className?: string;
}

export interface SimpleModeProps extends BaseSupportPageProps {
  mode: "simple";
  items: SupportItem[];
  onItemClick: (key: string) => void;
}

export interface PQRModeProps extends BaseSupportPageProps {
  mode: "pqr";
  pqrs: PQR[];
  onPQRClick: (pqrId: string) => void;
  icon: string;
  iconColor: string;
  backgroundColor: string;
}

// ✅ Nuevo modo para vista de detalle
export interface PQRDetailModeProps extends BaseSupportPageProps {
  mode: "pqr-detail";
  pqr: PQR;
  onFinalizePQR?: (pqrId: string) => void;
  icon: string;
  iconColor: string;
  backgroundColor: string;
  isReadOnly?: boolean;
}

export type SupportPageProps = SimpleModeProps | PQRModeProps | PQRDetailModeProps;

// ===== NAVIGATION TYPES =====

export type SupportItemKey = "generate-new" | "ticket-search" | "in-progress" | "solved";
export type SupportMode = "main" | "in-progress" | "solved";

// ===== EVENT HANDLERS =====

export type KeyboardEventHandler = (
  event: React.KeyboardEvent<HTMLDivElement>,
  key: string
) => void;

export type PQRKeyboardEventHandler = (
  event: React.KeyboardEvent<HTMLDivElement>,
  pqrId: string
) => void;
