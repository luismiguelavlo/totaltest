"use client";

import React, { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { HistoryLayout } from "../_components/HistoryLayout";
import { HistoryVehicleCard } from "../_components/history-vehicle-card/HistoryVehicleCard";
import { useUserPayments } from "@/hooks";
import { Payment } from "@/core/entities/payment.entity";
import { VehicleType } from "@/app/(auth)/_components/shared/vehicle.types";

// Mapea vehicleType de string a VehicleType enum
const mapVehicleTypeStringToComponentType = (vehicleType: string): VehicleType => {
  const normalized = vehicleType.toLowerCase();
  if (normalized === "motorcycle") return VehicleType.MOTORCYCLE;
  if (normalized === "car") return VehicleType.CAR;
  if (normalized === "truck") return VehicleType.TRUCK;
  if (normalized === "bus") return VehicleType.BUS;
  return VehicleType.CAR; // Default
};

// Obtiene la imagen del vehículo según su tipo
const getVehicleImage = (vehicleType: VehicleType): string => {
  switch (vehicleType) {
    case VehicleType.MOTORCYCLE:
      return "/imgs/Motocicleta.svg";
    case VehicleType.TRUCK:
      return "/imgs/Camion.svg";
    case VehicleType.BUS:
      return "/imgs/Bus.svg";
    case VehicleType.CAR:
    default:
      return "/imgs/Carro.svg";
  }
};

// Traduce vehicleType a texto legible en español
const getVehicleTypeName = (vehicleType: string): string => {
  const normalized = vehicleType.toLowerCase();
  switch (normalized) {
    case "motorcycle":
      return "Motocicleta";
    case "truck":
      return "Camión";
    case "bus":
      return "Bus";
    case "car":
    default:
      return "Vehículo";
  }
};

const VehiclesHistoryPage: React.FC = () => {
  const router = useRouter();
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const lastSearchRef = useRef<string>("");

  // Debounce para la búsqueda (esperar 800ms después de que el usuario deje de escribir)
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmedValue = searchValue.trim();
      // Solo actualizar si el valor realmente cambió
      if (trimmedValue !== lastSearchRef.current) {
        lastSearchRef.current = trimmedValue;
        setDebouncedSearch(trimmedValue);
      }
    }, 800); // Aumentado a 800ms para reducir llamadas

    return () => clearTimeout(timer);
  }, [searchValue]);

  // Memoizar el input para evitar recreaciones innecesarias
  // Solo crear el objeto si hay un valor y es diferente al anterior
  const searchInput = useMemo(() => {
    const trimmed = debouncedSearch.trim();
    if (!trimmed) {
      return undefined;
    }
    return { plate: trimmed };
  }, [debouncedSearch]);

  // Usar el hook con el parámetro plate si hay búsqueda
  const { userPayments, loading, error } = useUserPayments(searchInput);

  const handleSearchChange = useCallback((value: string) => {
    setSearchValue(value);
  }, []);

  const handleVehicleClick = (vehiclePlate: string) => {
    // Puede implementarse navegación a detalle del vehículo si es necesario
  };

  // Mapear los datos de groupedByVehicle al formato esperado por HistoryVehicleCard
  const vehicleHistoryData = useMemo(() => {
    if (!userPayments?.groupedByVehicle) {
      return [];
    }

    return userPayments.groupedByVehicle.map((group) => {
      // Formatear información del vehículo
      const location = group.vehicle.department && group.vehicle.municipality
        ? `${group.vehicle.department.name} ${group.vehicle.municipality.name}`
        : group.vehicle.department?.name ?? group.vehicle.municipality?.name ?? "";

      // Mapear vehicleType a enum y obtener imagen
      const vehicleTypeEnum = mapVehicleTypeStringToComponentType(group.vehicle.vehicleType);
      const vehicleImage = getVehicleImage(vehicleTypeEnum);

      // Obtener tipo de vehículo traducido (usar vehicleType en lugar de className)
      const vehicleTypeName = getVehicleTypeName(group.vehicle.vehicleType);
      
      // Obtener displacement como string
      const vehicleEngine = group.vehicle.displacement ? String(group.vehicle.displacement) : "";

      const vehicleInfo = {
        plate: group.vehicle.plate,
        location,
        make: group.vehicle.brandName ?? group.vehicle.brand,
        year: group.vehicle.year ? String(group.vehicle.year) : "", // Año como string
        type: vehicleTypeName, // Tipo de vehículo traducido (vehicleType: "car" -> "Vehículo")
        engine: vehicleEngine, // Displacement como string (ej: "1600")
        image: vehicleImage, // Imagen según el tipo de vehículo
      };

      // Formatear pagos al formato esperado
      const formattedPayments = group.payments.map((payment: Payment) => ({
        id: payment.id,
        name: "Imp. Departamental", // Nombre del trámite
        validity: payment.paymentDate, // Usar fecha de pago como vigencia
        price: payment.totalAmount,
        status: 'selected' as const, // Los pagos históricos están completados
        entityType: 'vehicle' as const,
        entityId: group.vehicle.plate,
      }));

      return {
        vehicle: vehicleInfo,
        payments: formattedPayments,
      };
    });
  }, [userPayments]);

  // Mostrar estado de carga
  if (loading) {
    return (
      <HistoryLayout
        title="Histórico de vehículos"
        subtitle="Consulta tus últimos pagos realizados"
        searchPlaceholder="Placa, fecha o nombre de trámite"
        onBack={() => router.back()}
        onSearchChange={handleSearchChange}
      >
        <div className="emptyStatehistory">
          <p className="emptyTitle">Cargando pagos...</p>
        </div>
      </HistoryLayout>
    );
  }

  // Mostrar error si existe
  if (error) {
    return (
      <HistoryLayout
        title="Histórico de vehículos"
        subtitle="Consulta tus últimos pagos realizados"
        searchPlaceholder="Placa, fecha o nombre de trámite"
        onBack={() => router.back()}
        onSearchChange={handleSearchChange}
      >
        <div className="emptyStatehistory">
          <img src="/imgs/historico.svg" alt="Error" className="emptyIcon" />
          <p className="emptyTitle">Error al cargar los pagos</p>
          <p style={{ color: '#898989', marginTop: '8px' }}>{error}</p>
        </div>
      </HistoryLayout>
    );
  }

  return (
    <HistoryLayout
      title="Histórico de vehículos"
      subtitle="Consulta los últimos pagos realizados"
      searchPlaceholder="Búsqueda por placa"
      onBack={() => router.back()}
      onSearchChange={handleSearchChange}
    >
      {vehicleHistoryData.length > 0 ? (
        vehicleHistoryData.map((item, index) => (
          <HistoryVehicleCard
            key={item.vehicle.plate ?? index}
            vehicle={item.vehicle}
            payments={item.payments}
            onClick={() => handleVehicleClick(item.vehicle.plate)}
          />
        ))
      ) : (
        <div className="emptyStatehistory">
          <img src="/imgs/historico.svg" alt="No hay resultados" className="emptyIcon" />
          <p className="emptyTitle">No encontramos resultados</p>
        </div>
      )}
    </HistoryLayout>
  );
};

export default VehiclesHistoryPage;


