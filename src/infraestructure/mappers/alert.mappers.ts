import { AlertTime, AlertConfiguration, UserAlertTypesStatus } from '@/core/entities/alert.entity';
import {
  AlertTimeDTO,
  AlertConfigurationDTO,
  GetAlertTimesResponseDTO,
  CreateAlertConfigurationResponseDTO,
  GetUserAlertTimeResponseDTO,
} from '@/infraestructure/interfaces/alert-response.interface';

/**
 * Mapea un DTO de alert time a la entidad de dominio
 *
 * @param dto - DTO de alert time
 * @returns Entidad AlertTime
 */
export const mapAlertTimeDTOToEntity = (dto: AlertTimeDTO): AlertTime => {
  return {
    id: dto.id,
    name: dto.name,
    daysBefore: dto.daysBefore,
    isActive: dto.isActive,
  };
};

/**
 * Mapea la respuesta DTO de alert times a un array de entidades
 *
 * @param dto - DTO de respuesta del servicio
 * @returns Array de entidades AlertTime
 */
export const mapGetAlertTimesDTOToEntities = (dto: GetAlertTimesResponseDTO): AlertTime[] => {
  return dto.data.map(mapAlertTimeDTOToEntity);
};

/**
 * Mapea un DTO de alert configuration a la entidad de dominio
 *
 * @param dto - DTO de alert configuration
 * @returns Entidad AlertConfiguration
 */
export const mapAlertConfigurationDTOToEntity = (dto: AlertConfigurationDTO): AlertConfiguration => {
  return {
    id: dto.id,
    reminderId: dto.reminderId,
    vehicleDebtId: dto.vehicleDebtId,
    alertTimeId: dto.alertTimeId,
    isActive: dto.isActive,
    notificationChannels: dto.notificationChannels as ("email" | "sms" | "push" | "wpp")[],
    nextCheckDate: dto.nextCheckDate ? new Date(dto.nextCheckDate) : null,
    lastSentAt: dto.lastSentAt ? new Date(dto.lastSentAt) : null,
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
  };
};

/**
 * Mapea la respuesta DTO de creación de alert configuration a la entidad
 * Maneja tanto respuestas individuales (Mode 1) como masivas (Mode 2 o 3)
 *
 * @param dto - DTO de respuesta del servicio
 * @returns Entidad AlertConfiguration (primera configuración en caso de respuesta masiva)
 */
export const mapCreateAlertConfigurationDTOToEntity = (dto: CreateAlertConfigurationResponseDTO): AlertConfiguration => {
  // Si es respuesta masiva, retornar la primera configuración
  if ('count' in dto.data && 'configurations' in dto.data) {
    return mapAlertConfigurationDTOToEntity(dto.data.configurations[0]);
  }
  // Si es respuesta individual
  return mapAlertConfigurationDTOToEntity(dto.data);
};

/**
 * Mapea la respuesta DTO de creación masiva de alert configurations
 *
 * @param dto - DTO de respuesta del servicio
 * @returns Objeto con count, type y array de configuraciones
 */
export const mapCreateBulkAlertConfigurationDTOToEntities = (
  dto: CreateAlertConfigurationResponseDTO
): { count: number; type: "vehicles" | "immovables"; configurations: AlertConfiguration[] } | null => {
  // Si es respuesta masiva
  if ('count' in dto.data && 'configurations' in dto.data) {
    return {
      count: dto.data.count,
      type: dto.data.type,
      configurations: dto.data.configurations.map(mapAlertConfigurationDTOToEntity),
    };
  }
  // Si es respuesta individual, retornar null
  return null;
};

/**
 * Mapea la respuesta DTO de alert time del usuario a la entidad (versión antigua - compatibilidad)
 *
 * @param dto - DTO de respuesta del servicio
 * @returns Entidad AlertTime o null si el usuario no tiene alertas configuradas
 */
export const mapGetUserAlertTimeDTOToEntity = (dto: GetUserAlertTimeResponseDTO): AlertTime | null => {
  // Si viene el formato nuevo con alertConfigurations
  if ('alertConfigurations' in dto.data && Array.isArray(dto.data.alertConfigurations)) {
    const configs = dto.data.alertConfigurations;
    if (configs.length === 0) {
      return null;
    }
    // Retornar el alertTime de la primera configuración (todas deberían tener el mismo)
    return mapAlertTimeDTOToEntity(configs[0].alertTime);
  }
  // Formato antiguo (por compatibilidad) - TypeScript puede no reconocer esta propiedad
  const dataWithAlertTime = dto.data as { alertTime?: AlertTimeDTO };
  if (dataWithAlertTime.alertTime && typeof dataWithAlertTime.alertTime === 'object' && 'id' in dataWithAlertTime.alertTime) {
    return mapAlertTimeDTOToEntity(dataWithAlertTime.alertTime);
  }
  return null;
};

/**
 * Mapea la respuesta DTO de configuraciones del usuario a información de tipos
 *
 * @param dto - DTO de respuesta del servicio
 * @returns Información sobre qué tipos de alertas tiene el usuario
 */
export const mapGetUserAlertTypesStatus = (dto: GetUserAlertTimeResponseDTO): UserAlertTypesStatus => {
  // Si viene el formato nuevo con alertConfigurations
  if ('alertConfigurations' in dto.data && Array.isArray(dto.data.alertConfigurations)) {
    const configs = dto.data.alertConfigurations;
    
    // Buscar configuraciones de inmuebles
    const immovableConfig = configs.find(c => c.type === "immovable");
    // Buscar configuraciones de vehículos
    const vehicleConfig = configs.find(c => c.type === "vehicle");
    
    return {
      hasImmovables: !!immovableConfig,
      hasVehicles: !!vehicleConfig,
      immovablesAlertTime: immovableConfig ? mapAlertTimeDTOToEntity(immovableConfig.alertTime) : null,
      vehiclesAlertTime: vehicleConfig ? mapAlertTimeDTOToEntity(vehicleConfig.alertTime) : null,
    };
  }
  
  // Formato antiguo (por compatibilidad) - TypeScript puede no reconocer esta propiedad
  const dataWithAlertTime = dto.data as { alertTime?: AlertTimeDTO };
  if (dataWithAlertTime.alertTime && typeof dataWithAlertTime.alertTime === 'object' && 'id' in dataWithAlertTime.alertTime) {
    return {
      hasImmovables: true,
      hasVehicles: false,
      immovablesAlertTime: mapAlertTimeDTOToEntity(dataWithAlertTime.alertTime),
      vehiclesAlertTime: null,
    };
  }
  
  return {
    hasImmovables: false,
    hasVehicles: false,
    immovablesAlertTime: null,
    vehiclesAlertTime: null,
  };
};


