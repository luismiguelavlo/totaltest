import { SupportItem, PQR } from "../types/support";

// ===== SUPPORT ITEMS DATA =====
export const SUPPORT_ITEMS: SupportItem[] = [
  {
    key: "generate-new",
    label: "Generar Nueva",
    icon: "pi pi-plus-circle",
    iconColor: "#A5FEFF",
    backgroundColor: "rgba(165, 254, 255, 0.20)",
  },
  {
    key: "in-progress",
    label: "En Proceso",
    icon: "pi pi-exclamation-circle",
    iconColor: "#CD2428",
    backgroundColor: "rgba(205, 36, 40, 0.20)",
  },
  {
    key: "solved",
    label: "Solucionadas",
    icon: "pi pi-check-circle",
    iconColor: "#04C759",
    backgroundColor: "rgba(4, 199, 89, 0.20)",
  },
];

// ===== PQR DATA =====
export const IN_PROGRESS_PQRS: PQR[] = [
  {
    id: "#000105062025",
    fechaSolicitud: "05 MAY 2025",
    entidad: "Gobernación - Santander",
    tipoTramite: "Impuesto Vehicular",
    detallesCaso: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Donec egestas consectetur sapien, quis iaculis est imperdiet id. Pellentesque sollicitudin eu augue....",
    // ✅ Nuevos campos de usuario
    nombres: "Mario Andres",
    apellidos: "Mendoza Alvarado",
    numeroDocumento: "10987654321",
    email: "mario@gmail.com",
    telefono: "3175301626",
  },
];

export const SOLVED_PQRS: PQR[] = [
  {
    id: "PQR-001",
    fechaSolicitud: "15 ENE 2024",
    entidad: "Gob. Santander",
    tipoTramite: "Impuesto de Registro",
    detallesCaso: "Consulta sobre cálculo de impuesto de registro vehicular",
    fechaSolucion: "20 ENE 2024",
    // ✅ Nuevos campos de usuario
    nombres: "Mario Andres",
    apellidos: "Mendoza Alvarado",
    numeroDocumento: "10987654321",
    email: "mario@gmail.com",
    telefono: "3175301626",
    respuesta: "La información sobre estampillas municipales ha sido enviada a su correo electrónico. Las estampillas se pueden adquirir en las oficinas de la Alcaldía de Bucaramanga o a través del portal web municipal. El horario de atención es de lunes a viernes de 8:00 AM a 5:00 PM.",
    },
  {
    id: "PQR-002",
    fechaSolicitud: "10 ENE 2024",
    entidad: "Alc. Bucaramanga",
    tipoTramite: "Estampillas",
    detallesCaso: "Solicitud de información sobre estampillas municipales",
    fechaSolucion: "18 ENE 2024",
    // ✅ Nuevos campos de usuario
    nombres: "Mario Andres",
    apellidos: "Mendoza Alvarado",
    numeroDocumento: "10987654321",
    email: "mario@gmail.com",
    telefono: "3175301626",
    // ✅ Respuesta para PQR solucionada
    respuesta: "La información sobre estampillas municipales ha sido enviada a su correo electrónico. Las estampillas se pueden adquirir en las oficinas de la Alcaldía de Bucaramanga o a través del portal web municipal. El horario de atención es de lunes a viernes de 8:00 AM a 5:00 PM.",
  },
  {
    id: "PQR-003",
    fechaSolicitud: "05 ENE 2024",
    entidad: "Transito Bucaramanga",
    tipoTramite: "SOAT",
    detallesCaso: "Consulta sobre renovación de SOAT",
    fechaSolucion: "12 ENE 2024",
    // ✅ Nuevos campos de usuario
    nombres: "Mario Andres",
    apellidos: "Mendoza Alvarado",
    numeroDocumento: "10987654321",
    email: "mario@gmail.com",
    telefono: "3175301626",
    // ✅ Respuesta para PQR solucionada
    respuesta: "El SOAT debe renovarse anualmente antes del vencimiento. Puede realizar la renovación en cualquier aseguradora autorizada o a través del portal web de la Superintendencia Financiera. Le recomendamos renovar con al menos 15 días de anticipación para evitar multas.",
  },
];

// ===== NAVIGATION ROUTES =====
export const ROUTES = {
  support: "/profile/support",
  generateNew: "/profile/support/generate-new",
} as const;
