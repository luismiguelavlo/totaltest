import React, { useMemo } from "react";
import { PropertyIcon } from "./icons";

type EntityIconSelectorProps = {
  icons: string[] | PropertyIcon[];
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  containerClass: string;
  chipClass: string;
  imgClass: string;
  selectedClass: string;
};

const EntityIconSelector: React.FC<EntityIconSelectorProps> = ({
  icons,
  selectedIndex,
  onSelect,
  containerClass,
  chipClass,
  imgClass,
  selectedClass,
}) => {
  // Helper para obtener la ruta del icono (soporta tanto string[] como PropertyIcon[])
  const getIconSrc = (icon: string | PropertyIcon): string => {
    return typeof icon === 'string' ? icon : icon.icon;
  };

  // IDs únicos estables para las keys de los iconos
  const iconKeys = useMemo(
    () => icons.map((icon, idx) => {
      const iconSrc = getIconSrc(icon);
      // Usar la ruta del icono como parte de la key si es posible, o el índice como fallback
      return `icon-${iconSrc}-${idx}`;
    }),
    [icons]
  );

  return (
    <div className={containerClass}>
      {icons.map((icon, idx) => {
        const iconSrc = getIconSrc(icon);
        return (
          <button
            key={iconKeys[idx]}
            type="button"
            className={`${chipClass} ${selectedIndex === idx ? selectedClass : ""}`}
            aria-label="Seleccionar icono"
            aria-pressed={selectedIndex === idx}
            onClick={() => onSelect(idx)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(idx);
              }
            }}
          >
            <img src={iconSrc} alt="icono" className={imgClass} />
          </button>
        );
      })}
    </div>
  );
};

export default EntityIconSelector;


