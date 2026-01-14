"use client";

import React from "react";
import { useSearchParams } from "next/navigation";
import { usePQRRedux, useSupportNavigation } from "@/hooks";
import SupportPage from "../ui/SupportPage";

// ===== COMPONENT =====
const PQRDetailPage: React.FC = () => {
  const searchParams = useSearchParams();
  const { inProgressPQRs, solvedPQRs, handleFinalizePQR } = usePQRRedux();
  const { navigateBack, navigateFromPQRDetail, navigateToItem } = useSupportNavigation();
  
  // Detectar modo invitado desde los parámetros de URL - buscar en todos los parámetros mode
  const allModes = searchParams.getAll('mode');
  const isGuestMode = allModes.includes('guest');

  const pqrId = searchParams.get("id");
  
  if (!pqrId) {
    return (
      <SupportPage>
        <SupportPage.Header>
          <SupportPage.Title 
            title="PQR no encontrada" 
            showBackButton={true}
            onBack={() => navigateBack("pqr-detail")}
          />
        </SupportPage.Header>
        <SupportPage.Content>
          <SupportPage.Error
            title="PQR no encontrada"
            message="No se proporcionó un ID de PQR."
            onRetry={() => navigateBack("pqr-detail")}
            retryLabel="Volver al Soporte"
          />
        </SupportPage.Content>
      </SupportPage>
    );
  }

  const decodedId = decodeURIComponent(pqrId);
  const pqr = [...inProgressPQRs, ...solvedPQRs].find(p => p.id === decodedId);
  
  if (!pqr) {
    return (
      <SupportPage>
        <SupportPage.Header>
          <SupportPage.Title 
            title="PQR no encontrada" 
            showBackButton={true}
            onBack={() => navigateBack("pqr-detail")}
          />
        </SupportPage.Header>
        <SupportPage.Content>
          <SupportPage.Error
            title="PQR no encontrada"
            message="La PQR que buscas no existe o ha sido eliminada."
            details={`ID buscado: ${decodedId}`}
            onRetry={() => navigateBack("pqr-detail")}
            retryLabel="Volver al Soporte"
          />
        </SupportPage.Content>
      </SupportPage>
    );
  }

  const isInProgress = inProgressPQRs.some((p) => p.id === decodedId);
  const iconVariant = isInProgress ? "in-progress" : "solved";

  const handleBack = (): void => {
    // En modo invitado, regresar a la búsqueda de tickets
    if (isGuestMode) {
      navigateToItem("ticket-search");
    } else {
      // En modo autenticado, usar la navegación normal
      navigateFromPQRDetail(decodedId, inProgressPQRs, solvedPQRs);
    }
  };

  return (
    <SupportPage>
      <SupportPage.Header>
        <SupportPage.Title 
          title="PQR" 
          showBackButton={true}
          onBack={handleBack}
        />
      </SupportPage.Header>
      <SupportPage.Content>
        <SupportPage.PQRDetail
          pqr={pqr}
          onFinalizePQR={isInProgress ? handleFinalizePQR : undefined}
          isReadOnly={!isInProgress}
        >
          <SupportPage.Icon variant={iconVariant} size="large" />
          <SupportPage.UserFields pqr={pqr} />
          <SupportPage.Divider spacing="large" />
          <SupportPage.CaseFields pqr={pqr} />
          {isInProgress && (
            <SupportPage.FinalizeButton 
              pqrId={pqr.id} 
              onFinalize={handleFinalizePQR} 
            />
          )}
          {!isInProgress && pqr.respuesta && (
            <SupportPage.ResponseCard pqr={pqr} />
          )}
        </SupportPage.PQRDetail>
      </SupportPage.Content>
    </SupportPage>
  );
};

PQRDetailPage.displayName = "PQRDetailPage";

export default PQRDetailPage;
