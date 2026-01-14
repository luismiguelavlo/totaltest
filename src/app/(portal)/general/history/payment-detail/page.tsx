"use client";

import React, { useMemo, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PaymentSummaryDetail } from "../_components/payment-summary-detail";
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

// Obtiene el icono del método de pago según el tipo
const getPaymentMethodIcon = (paymentMethod: string): string => {
  const normalized = paymentMethod.toLowerCase();
  if (normalized.includes("credit_card") || normalized.includes("debit_card") || normalized.includes("tarjeta")) {
    return "/imgs/tarjetas.svg";
  }
  if (normalized.includes("bank_transfer") || normalized.includes("transferencia") || normalized.includes("pse")) {
    return "/imgs/pse_logo.svg";
  }
  if (normalized.includes("cash") || normalized.includes("efectivo") || normalized.includes("fisico")) {
    return "/imgs/cash, money, currency, payment, finance.png";
  }
  // Default
  return "/imgs/cash, money, currency, payment, finance.png";
};

// Componente de carga (removido - no se muestra estado de carga)
// const LoadingFallback = () => (
//   <div style={{ 
//     display: 'flex', 
//     justifyContent: 'center', 
//     alignItems: 'center', 
//     minHeight: '100dvh',
//     flexDirection: 'column',
//     gap: '16px'
//   }}>
//     <i className="pi pi-spin pi-spinner" style={{ fontSize: '2rem', color: '#1BECF5' }} />
//     <p style={{ color: '#898989' }}>Cargando detalles del pago...</p>
//   </div>
// );

// Componente principal que usa searchParams
const PaymentDetailContent: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { userPayments, loading, error, refetch } = useUserPayments();
  
  const entityType = searchParams.get('type') as 'vehicle' | 'property' | null;
  const paymentId = searchParams.get('paymentId');

  // Si no hay tipo o paymentId, redirigir al historial
  useEffect(() => {
    if (!entityType || !paymentId) {
      router.push('/general/history/vehicles');
    }
  }, [entityType, paymentId, router]);

  // Buscar el pago específico por ID
  const payment = useMemo(() => {
    if (!userPayments?.payments || !paymentId) {
      return null;
    }
    return userPayments.payments.find((p: Payment) => p.id === paymentId);
  }, [userPayments, paymentId]);

  // Si hay error, intentar recargar una vez
  useEffect(() => {
    if (error && !loading && !userPayments) {
      const timer = setTimeout(() => {
        refetch();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [error, loading, userPayments, refetch]);

  // Formatear datos de la entidad (vehículo)
  const entityData = useMemo(() => {
    if (!payment?.vehicle) {
      return {};
    }

    const location = payment.vehicle.department && payment.vehicle.municipality
      ? `${payment.vehicle.department?.name ?? ""} ${payment.vehicle.municipality?.name ?? ""}`.trim()
      : payment.vehicle.department?.name ?? payment.vehicle.municipality?.name ?? "";

    // Obtener tipo de vehículo traducido
    const vehicleTypeName = getVehicleTypeName(payment.vehicle.vehicleType);
    
    // Obtener imagen del vehículo
    const vehicleTypeEnum = mapVehicleTypeStringToComponentType(payment.vehicle.vehicleType);
    const vehicleImage = getVehicleImage(vehicleTypeEnum);

    return {
      plate: payment.vehicle.plate,
      location,
      make: payment.vehicle.brandName ?? payment.vehicle.brand,
      year: payment.vehicle.year ? String(payment.vehicle.year) : "",
      type: vehicleTypeName,
      engine: payment.vehicle.displacement?.toString() ?? "",
      image: vehicleImage,
    };
  }, [payment]);

  // Formatear datos del pago
  const paymentData = useMemo(() => {
    if (!payment) {
      return null;
    }

    // Mapear método de pago a texto legible
    const paymentMethodMap: Record<string, string> = {
      credit_card: "Tarjeta de crédito",
      debit_card: "Tarjeta de débito",
      bank_transfer: "Transferencia bancaria",
      cash: "Pago en efectivo",
    };

    const paymentMethod = paymentMethodMap[payment.paymentMethod] ?? payment.paymentMethod;

    // Formatear fecha de pago (formato: YYYY-MM-DD -> "05 MAR 2025")
    const formatDate = (dateStr: string) => {
      // Parsear manualmente para evitar problemas de zona horaria
      const [year, month, day] = dateStr.split('-').map(Number);
      const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
      const dayStr = day.toString().padStart(2, '0');
      const monthStr = months[month - 1] ?? 'ENE';
      return `${dayStr} ${monthStr} ${year}`;
    };

    // Construir cargos desde los datos del pago
    const charges = [];
    
    if (payment.amount > 0) {
      charges.push({ name: "Impuesto", amount: payment.amount });
    }
    
    if (payment.lateFee > 0) {
      charges.push({ name: "Interés de mora", amount: payment.lateFee });
    }
    
    if (payment.penalty > 0) {
      charges.push({ name: "Sanción", amount: payment.penalty });
    }
    
    if (payment.discount > 0) {
      charges.push({ name: "Descuento", amount: payment.discount, isDiscount: true });
    }

    // Extraer año de la fecha de pago para la vigencia
    const paymentYear = payment.paymentDate.split('-')[0];

    return {
      paymentDate: formatDate(payment.paymentDate),
      paymentMethod,
      paymentMethodIcon: getPaymentMethodIcon(payment.paymentMethod),
      charges,
      total: payment.totalAmount,
      validityYear: paymentYear, // Año de vigencia extraído de la fecha de pago
      serviceName: "Imp. Departamental", // Nombre del trámite
    };
  }, [payment]);

  // Si no hay parámetros requeridos, no renderizar nada
  if (!entityType || !paymentId) {
    return null;
  }

  const handleBack = () => {
    router.back();
  };

  const handleSendEmail = () => {
    // Implementar lógica de envío por correo
  };

  const handleDownload = () => {
    // Implementar lógica de descarga
  };

  // No mostrar estado de carga, mostrar contenido directamente
  // if (loading && !userPayments) {
  //   return <LoadingFallback />;
  // }

  // Mostrar error si existe y no hay datos
  if (error && !userPayments) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100dvh',
        gap: '16px',
        padding: '20px'
      }}>
        <img src="/imgs/historico.svg" alt="Error" style={{ width: '120px', height: '120px' }} />
        <h2 style={{ color: '#F9F9F9', margin: 0 }}>Error al cargar el pago</h2>
        <p style={{ color: '#898989', textAlign: 'center', maxWidth: '400px' }}>
          {error}
        </p>
        <button
          onClick={() => router.push('/general/history/vehicles')}
          style={{
            padding: '12px 24px',
            borderRadius: '12px',
            border: '1px solid #073A46',
            background: 'rgba(3, 62, 71, 0.25)',
            color: '#F9F9F9',
            cursor: 'pointer',
            fontFamily: 'Urbanist',
            fontSize: '14px'
          }}
        >
          Volver al historial
        </button>
      </div>
    );
  }

  // Si no se encuentra el pago después de cargar, mostrar mensaje
  if (!loading && userPayments && !payment) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100dvh',
        gap: '16px',
        padding: '20px'
      }}>
        <img src="/imgs/historico.svg" alt="No encontrado" style={{ width: '120px', height: '120px' }} />
        <h2 style={{ color: '#F9F9F9', margin: 0 }}>Pago no encontrado</h2>
        <p style={{ color: '#898989', textAlign: 'center', maxWidth: '400px' }}>
          No se pudo encontrar el pago solicitado. Puede que haya sido eliminado o no exista.
        </p>
        <button
          onClick={() => router.push('/general/history/vehicles')}
          style={{
            padding: '12px 24px',
            borderRadius: '12px',
            border: '1px solid #073A46',
            background: 'rgba(3, 62, 71, 0.25)',
            color: '#F9F9F9',
            cursor: 'pointer',
            fontFamily: 'Urbanist',
            fontSize: '14px'
          }}
        >
          Volver al historial
        </button>
      </div>
    );
  }

  // Si no hay paymentData, no renderizar
  if (!payment || !paymentData) {
    return null;
  }

  return (
    <PaymentSummaryDetail
      entityType={entityType}
      entityData={entityData}
      paymentData={paymentData}
      onBack={handleBack}
      onSendEmail={handleSendEmail}
      onDownload={handleDownload}
    />
  );
};

// Componente wrapper con Suspense
const PaymentDetailPage: React.FC = () => {
  return (
    <Suspense fallback={null}>
      <PaymentDetailContent />
    </Suspense>
  );
};

export default PaymentDetailPage;
