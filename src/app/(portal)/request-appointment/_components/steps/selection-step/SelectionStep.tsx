import React, { useState, useImperativeHandle, forwardRef, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dropdown } from "primereact/dropdown";
import { ConfirmationDialog } from "../confirmation-dialog";
import styles from "./SelectionStep.module.scss";

// Schema de validación con Zod
const selectionSchema = z.object({
  sede: z.string().min(1, "Debe seleccionar una sede"),
  dia: z.string().min(1, "Debe seleccionar un día"),
  horario: z.string().min(1, "Debe seleccionar un horario"),
});

type SelectionFormData = z.infer<typeof selectionSchema>;

interface SelectionStepProps {
  onContinue?: () => void;
  onValidationChange?: (isValid: boolean) => void;
}

export interface SelectionStepRef {
  handleButtonClick: () => void;
}

export const SelectionStep = forwardRef<SelectionStepRef, SelectionStepProps>(({ onContinue, onValidationChange }, ref) => {
  const [showConfirmationDialog, setShowConfirmationDialog] = useState(false);

  // React Hook Form con validación Zod
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isValid },
  } = useForm<SelectionFormData>({
    resolver: zodResolver(selectionSchema),
    mode: "onChange",
    defaultValues: {
      sede: "",
      dia: "",
      horario: "",
    },
  });

  // Observar los valores del formulario
  const watchedValues = watch();

  // Función para calcular fechas reales dinámicamente
  const getDayWithDate = (dayValue: string) => {
    const days = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const dayIndex = days.indexOf(dayValue);
    
    if (dayIndex === -1) return dayValue;
    
    // Calcular el próximo día de la semana
    const today = new Date();
    const currentDay = today.getDay();
    const daysUntilTarget = (dayIndex + 1) - currentDay;
    
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() + daysUntilTarget);
    
    const dayName = days[dayIndex];
    const dayNumber = targetDate.getDate();
    const monthName = targetDate.toLocaleDateString('es-ES', { month: 'long' });
    
    return `${dayName}, ${dayNumber} de ${monthName}`;
  };

  // Notificar cambios en la validación al componente padre
  useEffect(() => {
    onValidationChange?.(isValid);
  }, [isValid, onValidationChange]);

  // Función para manejar el clic del botón del wrapper
  const handleWrapperButtonClick = () => {
    if (isValid) {
      setShowConfirmationDialog(true);
    }
  };

  // Exponer la función al componente padre
  useImperativeHandle(ref, () => ({
    handleButtonClick: handleWrapperButtonClick
  }));

  // Función para manejar la confirmación
  const handleConfirm = () => {
    setShowConfirmationDialog(false);
    onContinue?.();
  };

  // Función para manejar la cancelación
  const handleCancel = () => {
    setShowConfirmationDialog(false);
  };

  // Datos mock para los dropdowns
  const sedes = [
    { label: "Bucaramanga", value: "bucaramanga" },
    { label: "San Gil", value: "san-gil" },
    { label: "Barranca", value: "barranca" },
    { label: "Sincelejo", value: "sincelejo" },
    { label: "Caqueta", value: "caqueta" },
    { label: "Neiva", value: "neiva" }
  ];

  const dias = [
    { label: getDayWithDate('lunes'), value: 'lunes' },
    { label: getDayWithDate('martes'), value: 'martes' },
    { label: getDayWithDate('miércoles'), value: 'miercoles' },
    { label: getDayWithDate('jueves'), value: 'jueves' },
    { label: getDayWithDate('viernes'), value: 'viernes' },
    { label: getDayWithDate('sábado'), value: 'sabado' }
  ];

  const horarios = [
    { label: "8:00 AM - 10:00 AM", value: "8-10" },
    { label: "10:00 AM - 12:00 PM", value: "10-12" },
    { label: "2:00 PM - 4:00 PM", value: "14-16" },
    { label: "4:00 PM - 6:00 PM", value: "16-18" }
  ];

  return (
    <div className={styles.stepContent}>
      <h2 className={styles.stepTitle}>Selecciona los detalles de tu reservación de turno</h2>
      
      <form onSubmit={handleSubmit(handleWrapperButtonClick)} className={styles.formContainer}>
        {/* Dropdown de Sede */}
        <div className={styles.dropdownContainer}>
          <Controller
            name="sede"
            control={control}
            render={({ field }) => (
              <Dropdown
                {...field}
                options={sedes}
                placeholder="Selecciona un sede"
                className={`${styles.dropdown} ${errors.sede ? styles.error : ''}`}
                panelClassName={styles.dropdownPanel}
                showClear={false}
                filter={false}
                dropdownIcon="pi pi-angle-down"
              />
            )}
          />
          {errors.sede && (
            <span className={styles.errorMessage}>{errors.sede.message}</span>
          )}
        </div>

        {/* Dropdown de Día */}
        <div className={styles.dropdownContainer}>
          <Controller
            name="dia"
            control={control}
            render={({ field }) => (
              <Dropdown
                {...field}
                options={dias}
                placeholder="Selecciona un dia"
                className={`${styles.dropdown} ${errors.dia ? styles.error : ''}`}
                panelClassName={styles.dropdownPanel}
                showClear={false}
                filter={false}
                dropdownIcon="pi pi-calendar"
              />
            )}
          />
          {errors.dia && (
            <span className={styles.errorMessage}>{errors.dia.message}</span>
          )}
        </div>

        {/* Dropdown de Horario */}
        <div className={styles.dropdownContainer}>
          <Controller
            name="horario"
            control={control}
            render={({ field }) => (
              <Dropdown
                {...field}
                options={horarios}
                placeholder="Seleccione un rango de horario"
                className={`${styles.dropdown} ${errors.horario ? styles.error : ''}`}
                panelClassName={styles.dropdownPanel}
                showClear={false}
                filter={false}
                dropdownIcon="pi pi-clock"
              />
            )}
          />
          {errors.horario && (
            <span className={styles.errorMessage}>{errors.horario.message}</span>
          )}
        </div>
      </form>

      {/* Diálogo de confirmación */}
      <ConfirmationDialog
        visible={showConfirmationDialog}
        onHide={() => setShowConfirmationDialog(false)}
        title="Confirmación de reserva"
        subtitle="Por favor, verifique los datos de su reserva."
        selectedDay={dias.find(d => d.value === watchedValues.dia)?.label ?? watchedValues.dia}
        selectedTime={horarios.find(h => h.value === watchedValues.horario)?.label ?? watchedValues.horario}
        sede={sedes.find(s => s.value === watchedValues.sede)?.label ?? watchedValues.sede}
        reserva="123456789"
        motivo="Pago"
        acceptButtonText="Aceptar"
        cancelButtonText="Cancelar"
        onAccept={handleConfirm}
        onCancel={handleCancel}
      />
    </div>
  );
});
