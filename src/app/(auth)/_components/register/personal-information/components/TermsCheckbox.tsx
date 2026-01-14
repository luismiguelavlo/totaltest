/**
 * Terms Checkbox Component
 * 
 * This component handles the terms and conditions acceptance checkbox.
 * 
 * @module Components
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

import React from 'react';
import { Checkbox } from 'primereact/checkbox';
import { Controller, Control, FieldErrors } from 'react-hook-form';
import { PersonalInfoFormData } from '../../../schemas/personal-info.schema';
import formStyles from '../../../shared/Form.module.scss';
import styles from '../../../../register/page.module.scss';

/**
 * Props for the TermsCheckbox component
 */
interface TermsCheckboxProps {
  control: Control<PersonalInfoFormData>;
  errors: FieldErrors<PersonalInfoFormData>;
}

/**
 * Component for terms and conditions checkbox
 * 
 * This component renders the terms acceptance checkbox with proper
 * validation and error handling.
 * 
 * @param props - Component props
 * @returns JSX element
 * 
 * @example
 * ```typescript
 * <TermsCheckbox control={control} errors={errors} />
 * ```
 */
export const TermsCheckbox: React.FC<TermsCheckboxProps> = ({ control, errors }) => {
  return (
    <>
      <div className={styles.checkboxContainer}>
        <Controller
          name="acceptTerms"
          control={control}
          render={({ field }) => (
            <Checkbox
              className={styles.checkbox}
              inputId="acceptTerms"
              name="acceptTerms"
              checked={field.value ?? false}
              onChange={(e) => field.onChange(e.checked)}
            />
          )}
        />
        <label htmlFor="acceptTerms" className={styles.checkboxText}>
          Acepto la{" "}
          <a
            href="/pdf/pti_syc_3.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.linkText}
            onClick={(e) => e.stopPropagation()}
          >
            PTI
          </a>
          {" y la "}
          <a
            href="/pdf/autorizacion_tratamiento_datos_web.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.linkText}
            onClick={(e) => e.stopPropagation()}
          >
            ATP
          </a>
        </label>
      </div>
      <div className={formStyles.field}>
        {errors.acceptTerms && (
          <span className={formStyles.errorMessage}>
            {errors.acceptTerms.message}
          </span>
        )}
      </div>
    </>
  );
};
