/**
 * Phone Field Component
 * 
 * This component handles the phone number input field with proper validation.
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
 * Props for the PhoneField component
 */
interface PhoneFieldProps {
  register: UseFormRegister<PersonalInfoFormData>;
  errors: FieldErrors<PersonalInfoFormData>;
}

/**
 * Component for phone number input field
 * 
 * This component renders the phone number input with proper validation,
 * numeric input mode, and error handling.
 * 
 * @param props - Component props
 * @returns JSX element
 * 
 * @example
 * ```typescript
 * <PhoneField register={register} errors={errors} />
 * ```
 */
export const PhoneField: React.FC<PhoneFieldProps> = ({ register, errors }) => {
  return (
    <div className={formStyles.field}>
      <InputText 
        placeholder="Número de celular"
        autoComplete="off"
        inputMode="numeric"
        maxLength={10}
        keyfilter="int"
        {...register("phoneNumber")}
      />
      {errors.phoneNumber && (
        <span className={formStyles.errorMessage}>
          {errors.phoneNumber.message}
        </span>
      )}
    </div>
  );
};
