import GeneralClient from './GeneralClient';
import { getDepartmentsAction } from '@/actions/location/get-departments.action';
import { Department } from '@/core/entities/location.entity';

/**
 * ✅ CRÍTICO: Forzar renderizado dinámico porque esta ruta usa cookies
 * Next.js intenta renderizar estáticamente por defecto, pero el uso de cookies()
 * requiere renderizado dinámico en tiempo de ejecución
 */
export const dynamic = 'force-dynamic';

/**
 * Server Component wrapper para GeneralClient
 *
 * Pre-carga los departamentos en el servidor para evitar waterfall requests.
 * Los Server Actions obtienen las credenciales directamente desde variables de entorno.
 */
const page = async () => {
  // Fetch departamentos en el servidor (cacheado por React)
  let departments: Department[] = [];

  try {
    const result = await getDepartmentsAction();
    if (result.success && result.data) {
      departments = result.data;
    }
  } catch {
    // Silenciar error, GeneralClient puede hacer fallback
  }

  return <GeneralClient initialDepartments={departments} />;
};

export default page;
