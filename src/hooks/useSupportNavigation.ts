import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { SupportItemKey } from "../app/lib/types/support";
import { ROUTES } from "../app/lib/constants/support";
import { PQR } from "../app/lib/types";

// ===== TYPES =====
type SupportModeType = "main" | "in-progress" | "solved" | "pqr-detail";

// ===== HOOK PARA NAVEGACIÓN =====
export const useSupportNavigation = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const navigateToItem = useCallback((key: SupportItemKey): void => {
    // Verificar si estamos en modo invitado - buscar en todos los parámetros mode
    const allModes = searchParams.getAll('mode');
    const isGuestMode = allModes.includes('guest');
    const guestParam = isGuestMode ? '?mode=guest' : '';
    
    switch (key) {
      case "generate-new":
        router.push(`${ROUTES.generateNew}${guestParam}`);
        break;
      case "ticket-search":
        router.push(`/profile/support/ticket-search${guestParam}`);
        break;
      case "in-progress":
        router.push(`${ROUTES.support}?mode=in-progress`);
        break;
      case "solved":
        router.push(`${ROUTES.support}?mode=solved`);
        break;
      default: {
        const _exhaustiveCheck: never = key;
        throw new Error(`Opción no implementada: ${_exhaustiveCheck}`);
      }
    }
  }, [router, searchParams]);

  const navigateBack = useCallback((mode: SupportModeType): void => {
    // Verificar si estamos en modo invitado - buscar en todos los parámetros mode
    const allModes = searchParams.getAll('mode');
    const isGuestMode = allModes.includes('guest');
    const guestParam = isGuestMode ? '?mode=guest' : '';
    
    // Lógica inteligente para navegación entre modos
    switch (mode) {
      case "main":
        // Desde main, ir específicamente al perfil
        router.push(`/profile${guestParam}`);
        break;
      case "in-progress":
      case "solved":
        // Desde listas, ir a main
        router.push(`${ROUTES.support}${guestParam}`);
        break;
      case "pqr-detail":
        // Desde detail, ir a la lista correspondiente
        router.back();
        break;
      default:
        router.back();
    }
  }, [router, searchParams]);

  const navigateToSupport = useCallback((): void => {
    router.push(ROUTES.support);
  }, [router]);

  const navigateToPQRDetail = useCallback((pqrId: string): void => {
    const encodedId = encodeURIComponent(pqrId);
    // Verificar si estamos en modo invitado - buscar en todos los parámetros mode
    const allModes = searchParams.getAll('mode');
    const isGuestMode = allModes.includes('guest');
    const guestParam = isGuestMode ? '&mode=guest' : '';
    router.push(`/profile/support?mode=pqr-detail&id=${encodedId}${guestParam}`);
  }, [router, searchParams]);

  const navigateFromPQRDetail = useCallback((
    pqrId: string, 
    inProgressPQRs: PQR[], 
    solvedPQRs: PQR[]
  ): void => {
    const decodedId = decodeURIComponent(pqrId);
    const pqr = [...inProgressPQRs, ...solvedPQRs].find(p => p.id === decodedId);
    
    if (pqr) {
      const isInProgress = inProgressPQRs.some(p => p.id === decodedId);
      const targetMode = isInProgress ? "in-progress" : "solved";
      router.push(`/profile/support?mode=${targetMode}`);
    }
  }, [router]);

  return {
    navigateToItem,
    navigateBack,
    navigateToSupport,
    navigateToPQRDetail,
    navigateFromPQRDetail,
  };
};
