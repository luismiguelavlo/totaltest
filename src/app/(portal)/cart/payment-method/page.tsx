import PaymentMethodClient from "./PaymentMethodClient";

/**
 * Server Component wrapper para PaymentMethodClient
 * 
 * **Nota:** Las credenciales de SCI (UAPI, PAPI) ya no se pasan como props.
 * El componente cliente usa `getTokenAction` (Server Action) que obtiene las credenciales
 * directamente del servidor (variables de entorno), manteniéndolas más seguras.
 * 
 * Similar al patrón usado en AI Chat y validity-detail:
 * - Credenciales de SCI se obtienen en Server Actions desde process.env
 * - No se exponen al cliente
 */
export default function PaymentMethodPage() {
  return <PaymentMethodClient />;
}
