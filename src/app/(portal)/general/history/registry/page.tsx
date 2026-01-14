"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { HistoryLayout } from "../_components/HistoryLayout";
import { HistoryDocumentCard } from "../_components/history-document-card/HistoryDocumentCard";
import { Document } from "@/types/cart.types";

// Mock data para el historial de impuestos de registro - vacío para mostrar estado vacío
interface RegistryHistoryItem {
  id: string;
  document: Document;
  payments: Array<{ id: string; name: string; price: number }>;
}

const mockRegistryHistory: RegistryHistoryItem[] = [];

const RegistryHistoryPage: React.FC = () => {
  const router = useRouter();

  const handleDocumentClick = (documentNumber: string) => {
  
  };

  return (
    <HistoryLayout
      title="Histórico imp. de registro"
      subtitle="Consulta los últimos pagos realizados"
      searchPlaceholder="Boleta fiscal, nombres o fecha"
      onBack={() => router.back()}
    >
      {mockRegistryHistory.length > 0 ? (
        mockRegistryHistory.map((item) => (
          <HistoryDocumentCard
            key={item.id ?? item.document.number}
            document={item.document}
            payments={item.payments.map((payment) => ({
              ...payment,
              status: 'selected' as const,
              entityType: 'property' as const,
              entityId: item.document.number
            }))}
            onClick={() => handleDocumentClick(item.document.number)}
          />
        ))
      ) : (
        <div className="emptyStatehistory">
          <img src="/imgs/historico.svg" alt="No hay resultados" className="emptyIcon" />
          <p className="emptyTitle">No encontramos resultados</p>
        </div>
      )}
    </HistoryLayout>
  );
};

export default RegistryHistoryPage;


