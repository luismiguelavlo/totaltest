import { VehicleData, PropertyData } from '@/types/validity.types';
import { VehicleType } from '@/app/(auth)/_components';

export const mockVehicles: VehicleData[] = [
  {
    id: "vehicle1",
    type: VehicleType.CAR,
    image: "/imgs/car.png",
    plate: "BUI778",
    validities: [
      {
        id: "v1",
        title: "SOAT",
        date: "2025-05-05",
        status: "active",
        type: "vehicle",
      },
      {
        id: "v2",
        title: "Tec. Mecánico",
        date: "2024-12-01",
        status: "expired",
        type: "vehicle",
      },
      {
        id: "v3",
        title: "Imp. Departamental",
        date: "2025-12-05",
        status: "active",
        type: "vehicle",
      },
      {
        id: "v4",
        title: "Tran. Municipal",
        date: "",
        status: "no-date",
        type: "vehicle",
      },
    ],
  },
  {
    id: "vehicle2",
    type: VehicleType.CAR,
    image: "/imgs/car.png",
    plate: "ABC123",
    validities: [
      {
        id: "v5",
        title: "SOAT",
        date: "2025-08-15",
        status: "active",
        type: "vehicle",
      },
      {
        id: "v6",
        title: "Tec. Mecánico",
        date: "2025-03-20",
        status: "active",
        type: "vehicle",
      },
      {
        id: "v7",
        title: "Imp. Departamental",
        date: "2025-11-30",
        status: "active",
        type: "vehicle",
      },
      {
        id: "v8",
        title: "Tran. Municipal",
        date: "2025-06-10",
        status: "active",
        type: "vehicle",
      },
    ],
  },
  {
    id: "vehicle3",
    type: VehicleType.CAR,
    image: "/imgs/car.png",
    plate: "XYZ789",
    validities: [
      {
        id: "v9",
        title: "SOAT",
        date: "2025-01-15",
        status: "active",
        type: "vehicle",
      },
      {
        id: "v10",
        title: "Tec. Mecánico",
        date: "2025-11-30",
        status: "expired",
        type: "vehicle",
      },
      {
        id: "v11",
        title: "Imp. Departamental",
        date: "",
        status: "no-date",
        type: "vehicle",
      },
      {
        id: "v12",
        title: "Tran. Municipal",
        date: "2025-04-25",
        status: "active",
        type: "vehicle",
      },
    ],
  },
];

export const mockProperties: PropertyData[] = [
  {
    id: "property1",
    propertyName: "Mi oficina",
    image: "/imgs/officebuilding_3d.png",
    validities: [
      {
        id: "p1",
        title: "Energía eléctrica",
        date: "2024-05-05",
        status: "active",
        type: "property",
      },
      {
        id: "p2",
        title: "Agua",
        date: "2024-05-05",
        status: "active",
        type: "property",
      },
      {
        id: "p3",
        title: "Internet y Televisión",
        date: "2024-05-05",
        status: "active",
        type: "property",
      },
      {
        id: "p4",
        title: "Gas",
        date: "",
        status: "no-date",
        type: "property",
      },
    ],
  },
  {
    id: "property2",
    propertyName: "Casa principal",
    image: "/imgs/house_3d.png",
    validities: [
      {
        id: "p5",
        title: "Energía eléctrica",
        date: "2024-08-15",
        status: "active",
        type: "property",
      },
      {
        id: "p6",
        title: "Agua",
        date: "2024-07-20",
        status: "active",
        type: "property",
      },
      {
        id: "p7",
        title: "Internet y Televisión",
        date: "2024-12-31",
        status: "active",
        type: "property",
      },
      {
        id: "p8",
        title: "Gas",
        date: "2024-06-10",
        status: "active",
        type: "property",
      },
    ],
  },
  {
    id: "property3",
    propertyName: "Apartamento",
    image: "/imgs/convienience_3d.png",
    validities: [
      {
        id: "p9",
        title: "Energía eléctrica",
        date: "2024-03-15",
        status: "expired",
        type: "property",
      },
      {
        id: "p10",
        title: "Agua",
        date: "2025-11-30",
        status: "active",
        type: "property",
      },
      {
        id: "p11",
        title: "Internet y Televisión",
        date: "",
        status: "no-date",
        type: "property",
      },
      {
        id: "p12",
        title: "Gas",
        date: "2024-09-25",
        status: "active",
        type: "property",
      },
    ],
  },
];


