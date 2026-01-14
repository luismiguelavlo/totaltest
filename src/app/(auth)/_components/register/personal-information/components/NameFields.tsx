/**
 * Name Fields Component
 * 
 * This component handles the first name and last name input fields.
 * It's only rendered in normal mode (not social mode).
 * 
 * @module Components
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

import React from 'react';
import { InputText } from 'primereact/inputtext';
import { UseFormRegister, FieldErrors } from 'react-hook-form';
import { PersonalInfoFormData } from '../../../schemas/personal-info.schema';
import formStyles from '../../../shared/Form.module.scss';

/**
 * Props for the NameFields component
 */
interface NameFieldsProps {
  register: UseFormRegister<PersonalInfoFormData>;
  errors: FieldErrors<PersonalInfoFormData>;
}

/**
 * Component for name input fields
 * 
 * This component renders the first name and last name input fields
 * with proper validation and error handling.
 * 
 * @param props - Component props
 * @returns JSX element
 * 
 * @example
 * ```typescript
 * <NameFields register={register} errors={errors} />
 * ```
 */
export const NameFields: React.FC<NameFieldsProps> = ({ register, errors }) => {
  return (
    <>
      <div className={formStyles.field}>
        <InputText 
          placeholder="Nombre"
          autoComplete="off"
          {...register("firstName")}
        />
        {errors.firstName && (
          <span className={formStyles.errorMessage}>
            {errors.firstName.message}
          </span>
        )}
      </div>

      <div className={formStyles.field}>
        <InputText 
          placeholder="Apellido"
          autoComplete="off"
          {...register("lastName")}
        />
        {errors.lastName && (
          <span className={formStyles.errorMessage}>
            {errors.lastName.message}
          </span>
        )}
      </div>
    </>
  );
};
