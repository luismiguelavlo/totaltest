import React from "react";
import { RespuestaCard } from "../components/RespuestaCard";
import { PQR } from "@/app/lib/types";

interface SupportPageResponseCardProps {
  pqr: PQR;
  className?: string;
}

export const SupportPageResponseCard: React.FC<SupportPageResponseCardProps> = ({
  pqr,
  className = "",
}) => {
  if (!pqr.respuesta) {
    return null;
  }

  return (
    <div className={className}>
      <RespuestaCard respuesta={pqr.respuesta} />
    </div>
  );
};

SupportPageResponseCard.displayName = "SupportPageResponseCard";
