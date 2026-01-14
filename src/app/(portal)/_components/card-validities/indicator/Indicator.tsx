"use client";

import React from "react";
import dynamic from "next/dynamic";
import styles from "./Indicator.module.scss";

// Evitar SSR del Knob para prevenir desajustes de hidratación (diferencias de cálculo SVG)
const Knob = dynamic(() => import("primereact/knob").then((m) => m.Knob), {
  ssr: false,
});

interface IndicatorProps {
  size?: number;
  value?: number;
  valueTemplate?: string;
  valueColor?: string;
  rangeColor?: string;
  strokeWidth?: number;
  textColor?: string;
}

const Indicator: React.FC<IndicatorProps> = ({
  size = 40,
  value = 50,
  valueTemplate = "365 dias",
  valueColor = "var(--indicator-value-color, var(--main-3))",
  rangeColor = "rgba(2, 15, 29, 0.75)",
  strokeWidth = 12,
  textColor = "#ffffff",
}) => {
  // Limitar el valor a un máximo de 365 días para el cálculo del porcentaje del Knob
  // El Knob usa un rango de 0-100, pero queremos que 365 días = 100%
  const maxDays = 365;
  const clampedValue = Math.min(Math.max(value ?? 0, 0), maxDays);
  // Convertir días a porcentaje para el Knob (0-365 días = 0-100%)
  const percentageValue = (clampedValue / maxDays) * 100;
  
  return (
    <div className={styles.container}>
      <Knob
        value={percentageValue}
        min={0}
        max={100}
        size={size}
        valueColor={valueColor}
        strokeWidth={strokeWidth}
        rangeColor={rangeColor}
        textColor={textColor}
        valueTemplate={valueTemplate}
        className={styles.knob}
      />
    </div>
  );
};

export default Indicator;
