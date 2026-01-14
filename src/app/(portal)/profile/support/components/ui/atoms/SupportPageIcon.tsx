import React from "react";
import styles from "../SupportPage.module.scss";

// ===== TYPES =====
type SupportIconVariant = "generate-new" | "in-progress" | "solved";

interface SupportPageIconProps {
  variant: SupportIconVariant;
  size?: "small" | "medium" | "large";
  className?: string;
}

// ===== ICON CONFIGURATIONS =====
const ICON_CONFIGS = {
  "generate-new": {
    icon: "pi pi-plus-circle",
    iconColor: "#A5FEFF",
  },
  "in-progress": {
    icon: "pi pi-exclamation-circle",
    iconColor: "#CD2428",
  },
  "solved": {
    icon: "pi pi-check-circle",
    iconColor: "#04C759",
  },
} as const;

const SIZE_CLASSES = {
  small: styles.iconSmall,
  medium: styles.iconMedium,
  large: styles.iconLarge,
} as const;

// ===== COMPONENT =====
export const SupportPageIcon: React.FC<SupportPageIconProps> = ({
  variant,
  size = "medium",
  className = "",
}) => {
  const config = ICON_CONFIGS[variant];
  const sizeClass = SIZE_CLASSES[size];

  return (
    <div 
      className={`${styles.iconContainer} ${sizeClass} ${className}`}
      aria-hidden="true"
    >
      <i 
        className={config.icon}
        style={{ color: config.iconColor }}
      />
    </div>
  );
};

SupportPageIcon.displayName = "SupportPageIcon";