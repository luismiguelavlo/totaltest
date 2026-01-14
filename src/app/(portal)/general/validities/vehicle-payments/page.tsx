import VehiclePaymentsClient from "./VehiclePaymentsClient";

/**
 * Server Component wrapper para VehiclePaymentsClient
 * 
 * Nota: Las credenciales ya no se pasan como props.
 * Los Server Actions obtienen las credenciales directamente desde variables de entorno.
 */
const page = () => {
  return <VehiclePaymentsClient />;
};

export default page;
