import { ConfirmSummary } from "@/app/(portal)/general/components/ConfirmEntityDialog/ConfirmEntityDialog";
import { PropertyIcon } from "@/app/(portal)/general/components/AddEntitySheet/components/EntityIconSelector/icons";

// Helper para obtener la ruta del icono (soporta tanto string[] como PropertyIcon[])
const getIconSrc = (icon: string | PropertyIcon): string => {
  return typeof icon === 'string' ? icon : icon.icon;
};

interface SummaryValues {
  plate?: string;
  propertyName?: string;
  nickname?: string;
  department?: string | number | null;
  city?: string | number | null;
  address?: string;
  departmentId?: number | null;
  municipalityId?: number | null;
}

export const buildSummary = (
  type: "vehicle" | "property",
  values: SummaryValues,
  icons: string[] | PropertyIcon[],
  selectedIdx: number | null
): ConfirmSummary => {
  const selectedIcon = icons[selectedIdx ?? 0];
  const iconSrc = getIconSrc(selectedIcon);
  
  if (type === "vehicle") {
    // Para vehículos, solo mostramos los datos disponibles del formulario
    // Los datos completos (marca, año, tipo, etc.) se muestran en EntitySummary después de crear el vehículo
    const lines: string[] = [];
    
    if (values.department) {
      lines.push(String(values.department));
    }
    
    return {
      iconSrc: iconSrc,
      title: values.plate ?? "Placa",
      lines: lines.length > 0 ? lines : [],
    };
  }
  
  return {
    iconSrc: iconSrc,
    title: values.nickname ?? "Propiedad",
    lines: [
      `${values.department ? String(values.department) : ""}  ${values.city ? String(values.city) : ""}`,
      values.address ?? "",
    ],
  };
};
