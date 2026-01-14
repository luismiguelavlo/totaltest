import ValidityDetailClient from "./ValidityDetailClient";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/**
 * Server Component wrapper para ValidityDetailClient
 * 
 * Nota: Las credenciales ya no se pasan como props.
 * Los Server Actions obtienen las credenciales directamente desde variables de entorno.
 * 
 * En Next.js 16+, searchParams es una Promise que debe ser resuelta.
 */
const Page = async ({ searchParams }: PageProps) => {
  // Resolver searchParams (aunque no se use actualmente)
  await searchParams;
  
  return <ValidityDetailClient />;
};

export default Page;


