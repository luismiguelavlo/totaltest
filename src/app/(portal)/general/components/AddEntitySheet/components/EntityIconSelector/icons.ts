export const VEHICLE_ICONS = [
  "/imgs/Carro.svg",
  "/imgs/Jeep.svg",
  "/imgs/Motocicleta.svg",
  "/imgs/Campero.svg",
  "/imgs/Camioneta.svg",
  "/imgs/Taxis.svg",
  "/imgs/Bus.svg",
  "/imgs/Camion.svg",
  "/imgs/Camionv2.svg",
];

import { ImmovableType } from '@/core/entities/immovable.entity';

export interface PropertyIcon {
  icon: string;
  type: ImmovableType;
}

export const PROPERTY_ICONS: PropertyIcon[] = [
  { icon: "/imgs/Casona.svg", type: "house" },
  { icon: "/imgs/Edificio.svg", type: "apartment" },
  { icon: "/imgs/Oficina.svg", type: "offices" },
  { icon: "/imgs/Casa.svg", type: "house" },
  { icon: "/imgs/Hangar.svg", type: "garage" },
  { icon: "/imgs/Mansion.svg", type: "mansion" },
  { icon: "/imgs/Fabrica.svg", type: "factory" },
  { icon: "/imgs/Fabricav2.svg", type: "manufactory" },
  { icon: "/imgs/Museo.svg", type: "modern" },
  { icon: "/imgs/Granero.svg", type: "farm" },
];
