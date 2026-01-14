import { VehicleType } from '@/app/(auth)/_components';

export interface ValidityData {
  id: string;
  title: string;
  date: string;
  status: 'active' | 'expired' | 'no-date' | 'pending' | 'warning';
  type: 'vehicle' | 'property';
  manual?: boolean;
}

export interface VehicleData {
  id: string;
  type: VehicleType;
  image: string;
  plate: string;
  validities: ValidityData[];
  meta?: {
    department?: string;
    city?: string;
    make?: string;
    year?: string;
    kind?: string;
    cc?: string;
  };
}

export interface PropertyData {
  id: string;
  propertyName: string;
  image: string;
  validities: ValidityData[];
  meta?: {
    department?: string;
    city?: string;
    address?: string;
    immovableType?: string;
  };
}

export type ActiveSection = 'tramites' | 'vehicles' | 'properties';
