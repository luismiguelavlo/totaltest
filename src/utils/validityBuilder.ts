import { ValidityData } from "@/types/validity.types";
import { mockVehicles, mockProperties } from "@/app/(portal)/general/data/mockValidities";

export const buildDefaultVehicleValidities = (): ValidityData[] => {
  const template = mockVehicles?.[0]?.validities ?? [];
  const now = Date.now();
  return template.map((v, idx) => ({
    id: `veh-val-${now}-${idx}`,
    title: v.title,
    date: v.date,
    status: v.status,
    type: "vehicle",
  }));
};

export const buildDefaultPropertyValidities = (): ValidityData[] => {
  const template = mockProperties?.[0]?.validities ?? [];
  const now = Date.now();
  return template.map((v, idx) => ({
    id: `prop-val-${now}-${idx}`,
    title: v.title,
    date: v.date,
    status: v.status,
    type: "property",
  }));
};
