"use client";

import React from "react";
import { Dialog, InputSwitch } from "@/utils/primeReactLazy";
import styles from "./AddEntitySheet.module.scss";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { Controller } from "react-hook-form";
import ConfirmEntityDialog from "../ConfirmEntityDialog/ConfirmEntityDialog";
import ConfirmDeleteDialog from "../ConfirmDeleteDialog/ConfirmDeleteDialog";
import ConfirmOwnerDialog from "./components/ConfirmOwnerDialog/ConfirmOwnerDialog";
import NoMatchesDialog from "@/app/(portal)/general/validities/vehicle-payments/components/NoMatchesDialog/NoMatchesDialog";
import EntityIconSelector from "./components/EntityIconSelector/EntityIconSelector";
import SaveToggle from "./components/SaveToggle/SaveToggle";
import VehicleForm from "./components/VehicleForm/VehicleForm";
import PropertyForm from "./components/PropertyForm/PropertyForm";
import { DROPDOWN_ITEM_STYLE, DROPDOWN_PANEL_STYLE } from "./components/FormField/dropdownStyles";
import { buildSummary } from "@/utils/buildSummary";
import { AddEntitySheetProps } from "@/types/entityTypes";
import { useToast } from "@/contexts/ToastProvider";
import { useLocation, useAddEntitySheet } from "@/hooks";

const AddEntitySheet: React.FC<AddEntitySheetProps> = ({
  type,
  visible,
  onHide,
  onConfirm,
  confirmLabel,
  cancelLabel = "Cancelar",
  mode = "create",
  initialVehicle,
  initialProperty,
  origin = "default",
  onToggleChange,
  onPropertyCreated,
  onPropertyUpdated,
  onPropertyDeleted,
  onLoadingChange,
}) => {
  const toast = useToast();

  // Hook para obtener departamentos y municipios desde la API
  const { departments, municipalities } = useLocation();

  // ✨ FASE 4: Hook principal que orquesta toda la lógica
  const sheet = useAddEntitySheet({
    type,
      mode, 
      initialVehicle, 
    initialProperty,
      origin, 
    onToggleChange,
    onPropertyCreated,
    onPropertyUpdated,
    onPropertyDeleted,
    onLoadingChange,
    confirmLabel,
    cancelLabel,
    onConfirm,
    onHide,
    departments,
    municipalities,
  });

  // Desestructurar valores del hook para facilitar el uso
  const {
    form,
    dialogs,
    iconSelector,
    handlePlateInput,
    handleSubmitOpenConfirm,
    handleConfirmDelete,
    handleDialogShow,
    isSubmitting,
    isDeleting,
    deletingVehicle,
    finalConfirmLabel,
    subtitle,
    documentTypes,
    vehicleMunicipalities,
    vehicleHandler,
    submission,
  } = sheet;

  const { control, errors, isValid } = form;
  const { showOwnerConfirm, showConfirm, showDelete, showNoMatchesDialog, setShowOwnerConfirm, setShowDelete, setShowNoMatchesDialog } = dialogs;
  const { icons, selectedIdx, handleSelect } = iconSelector;
  
  // Usar las opciones del hook interno (que tiene los municipios cargados)
  const { departmentOptions, municipalityOptions, loadingDepartments, loadingMunicipalities, selectDepartment } = sheet;

  /**
   * Renderiza el formulario según el tipo de entidad
   */
  const renderForm = () => {
    if (type === "vehicle") {
      return (
        <form 
          className={styles.form} 
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmitOpenConfirm();
          }}
        >
          <VehicleForm
            control={control as any}
            errors={errors as any}
            onPlateInput={handlePlateInput}
            vehicleDepartments={[]}
            municipalities={vehicleMunicipalities}
            documentTypes={documentTypes}
            controlClass={styles.control}
            inputClass={styles.input}
            dropdownClass={styles.dropdown}
            errorTextClass={styles.errorText}
            dropdownItemStyle={DROPDOWN_ITEM_STYLE}
            dropdownPanelStyle={DROPDOWN_PANEL_STYLE}
            showPlateField={mode !== "edit"}
          />
          {origin === "vehicle-payments" && (
            <Controller
              name="saveToGarage"
              control={control}
              defaultValue={false}
              render={({ field }) => (
                <SaveToggle
                  inputId="saveToGarage"
                  checked={!!field.value}
                  onChange={(next) => {
                    field.onChange(next);
                    onToggleChange?.(next);
                  }}
                  containerClass={styles.saveToggleBox}
                  labelAfter='Añadir a "Mis vehículos"'
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <InputSwitch
                      inputId="saveToGarage"
                      checked={!!field.value}
                      onChange={(e) => {
                        field.onChange(!!e.value);
                        onToggleChange?.(!!e.value);
                      }}
                    />
                  </div>
                </SaveToggle>
              )}
            />
          )}
        </form>
      );
    }

    return (
      <form className={styles.form} onSubmit={handleSubmitOpenConfirm}>
        <PropertyForm
          control={control as any}
          errors={errors as any}
          departments={departmentOptions}
          cities={municipalityOptions}
          loadingDepartments={loadingDepartments}
          loadingMunicipalities={loadingMunicipalities}
          onDepartmentChange={(departmentId) => {
            selectDepartment(departmentId);
            form.setValue("city", null);
          }}
          controlClass={styles.control}
          inputClass={styles.input}
          dropdownClass={styles.dropdown}
          errorTextClass={styles.errorText}
          dropdownItemStyle={DROPDOWN_ITEM_STYLE}
          dropdownPanelStyle={DROPDOWN_PANEL_STYLE}
        />
        {origin === "vehicle-payments" && (
          <Controller
            name="saveToGarage"
            control={control}
            defaultValue={false}
            render={({ field }) => (
              <SaveToggle
                inputId="saveToGarageProp"
                checked={!!field.value}
                onChange={(next) => {
                  field.onChange(next);
                  onToggleChange?.(next);
                }}
                containerClass={styles.saveToggleBox}
                labelBefore='Añadir a "Mis propiedades"'
                labelAfter="Guardar en Mis propiedades"
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <InputSwitch
                    inputId="saveToGarageProp"
                    checked={!!field.value}
                    onChange={(e) => {
                      field.onChange(!!e.value);
                      onToggleChange?.(!!e.value);
                    }}
                  />
                </div>
              </SaveToggle>
            )}
          />
        )}
      </form>
    );
  };

  /**
   * Renderiza los botones según el modo (edit/create)
   */
  const renderButtons = () => {
    if (mode === "edit") {
      return (
        <>
          {type !== "vehicle" && (
            <>
              <button
                type="button"
                className="p-button p-button-primary"
                onClick={handleSubmitOpenConfirm}
                aria-label="Guardar cambios"
                disabled={!isValid || isSubmitting}
              >
                {isSubmitting ? <span>Guardando...</span> : <span>Guardar cambios</span>}
              </button>
              <button
                type="button"
                className="p-button p-button-secondary"
                onClick={onHide}
                aria-label="Descartar cambios"
                disabled={isSubmitting}
              >
                <span>Descartar cambios</span>
              </button>
            </>
          )}
          <button
            type="button"
            className="p-button p-button-transparent"
            onClick={() => setShowDelete(true)}
            aria-label="Eliminar"
            disabled={isSubmitting || isDeleting || deletingVehicle}
          >
            {isDeleting || deletingVehicle ? <span>Eliminando...</span> : <span>Eliminar</span>}
          </button>
        </>
      );
    }

    return (
      <>
        <button
          type="button"
          className="p-button p-button-primary"
          onClick={handleSubmitOpenConfirm}
          aria-label={finalConfirmLabel}
          disabled={!isValid || isSubmitting}
        >
          {isSubmitting ? <span>Creando...</span> : <span>{finalConfirmLabel}</span>}
        </button>
        <button
          type="button"
          className="p-button p-button-secondary"
          onClick={onHide}
          aria-label={cancelLabel}
          disabled={isSubmitting}
        >
          <span>{cancelLabel}</span>
        </button>
      </>
    );
  };

  return (
    <Dialog
      visible={visible}
      onShow={handleDialogShow}
      onHide={onHide}
      position="bottom"
      appendTo={typeof globalThis.window !== "undefined" ? document.body : undefined}
      baseZIndex={1000000000002}
      dismissableMask
      className={styles.sheetDialog}
      contentClassName={styles.sheetContent}
      style={{ width: "100vw", maxWidth: "100vw", margin: 0 }}
      modal
      draggable={false}
      resizable={false}
      showHeader={false}
    >
    <>
        <Navbar
          showTitle={true}
          showButtonBack={true}
          onBack={onHide}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          title={type === "vehicle" ? "Añadir vehículo" : "Añadir propiedad"}
        />
  <div className="main-container-dialog">
        <div className="subtitle">{subtitle}</div>

        <EntityIconSelector
          icons={icons}
          selectedIndex={selectedIdx}
          onSelect={handleSelect}
          containerClass={styles.iconRow}
          chipClass={styles.iconChip}
          imgClass={styles.iconImg}
          selectedClass={styles.selected}
        />

        {renderForm()}

          <div className="buttons">{renderButtons()}</div>
      </div>
      {/* Dialog de confirmación de propietario (solo para vehículos) */}
      {type === "vehicle" && (
        <ConfirmOwnerDialog
          visible={showOwnerConfirm}
          onHide={() => setShowOwnerConfirm(false)}
          onConfirm={async () => {
            setShowOwnerConfirm(false);
            onHide();
            
            try {
                await submission.commitEntity();
              toast.show({
                severity: "success",
                summary: "Cambios guardados correctamente",
                detail: "Tus cambios realizados fueron guardados correctamente.",
                life: 4000,
              });
            } catch (error: unknown) {
                const errorMessage =
                  error instanceof Error
                ? error.message 
                : "Lo sentimos, encontramos un error inesperado. Por favor reinicia el aplicativo e intente nuevamente.";
              
              toast.show({
                severity: "error",
                summary: "Error al crear vehículo",
                detail: errorMessage,
                life: 5000,
              });
            }
          }}
          onCancel={() => {
            setShowOwnerConfirm(false);
              vehicleHandler.setPendingVehicleInputs(null);
              vehicleHandler.setOwnerDocumentSuffix("***");
              vehicleHandler.setPendingDepartmentName("");
              vehicleHandler.setPendingMunicipalityName("");
            }}
            plate={form.watch("plate") ?? ""}
            documentSuffix={vehicleHandler.ownerDocumentSuffix}
        />
      )}

      {/* Dialog de confirmación de resumen - SOLO para modo edición de propiedades */}
        {type === "property" && mode === "edit" && (
        <ConfirmEntityDialog
          type={type}
          visible={showConfirm}
            onHide={() => dialogs.setShowConfirm(false)}
          onAccept={async () => {
            try {
                await submission.commitEntity();
              toast.show({
                severity: "success",
                summary: "Cambios guardados correctamente",
                detail: "Tus cambios realizados fueron guardados correctamente.",
                life: 4000,
              });
                dialogs.setShowConfirm(false);
              onHide();
            } catch (error: unknown) {
                const errorMessage =
                  error instanceof Error
                    ? error.message
                    : "Lo sentimos, encontramos un error inesperado. Por favor reinicia el aplicativo e intente nuevamente.";
              toast.show({
                severity: "error",
                summary: "Cambios no guardados",
                detail: errorMessage,
                life: 5000,
              });
            }
          }}
            summary={buildSummary(type, form.getValues(), icons, selectedIdx)}
        />
      )}

      {/* Confirmación de eliminación */}
      <ConfirmDeleteDialog
          kind={type === "vehicle" ? "vehicle" : "property"}
        visible={showDelete}
        onHide={() => setShowDelete(false)}
        onConfirm={handleConfirmDelete}
          title={type === "vehicle" ? "Eliminar vehículo" : "Eliminar dirección"}
          subtitle={
            type === "vehicle"
              ? `Estas seguro de eliminar el vehículo: ${initialVehicle?.plate ?? ""}`
              : `Estas seguro de eliminar la dirección: ${initialProperty?.meta?.address ?? ""}`
          }
          preListText={
            type === "vehicle"
              ? "Una vez eliminado no encontradas este vehículo de manera preliminar en:"
              : "Una vez eliminado no encontradas esta dirección de manera preliminar en:"
          }
          afterListText={"Adicionalmente no recibirás alertas de vigencias por vencer."}
          details={
            type === "vehicle"
              ? ["Histórico de trámites vehiculares", "Impuesto vehicular y transito municipal", "SOAT"]
              : ["Trámites hogar"]
          }
      />
      <NoMatchesDialog
        visible={showNoMatchesDialog}
        onHide={() => {
          setShowNoMatchesDialog(false);
        }}
      />
    </>
    </Dialog>
  );
};

export default AddEntitySheet;
