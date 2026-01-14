import React from "react";
import styles from "./PasswordRequirements.module.scss";

interface PasswordRequirementsProps {
  password: string;
  confirmPassword?: string;
  showConfirmation?: boolean;
  className?: string;
}

export const PasswordRequirements: React.FC<PasswordRequirementsProps> = ({
  password,
  confirmPassword = "",
  showConfirmation = false,
  className = "",
}) => {
  return (
    <div className={`${styles.passwordRequirements} ${className}`}>
      <ul className={styles.requirementsList}>
        <li className={`${styles.requirement} ${password && password.length >= 8 ? styles.met : ''}`}>
          8 caracteres mínimo
        </li>
        <li className={`${styles.requirement} ${password && /[a-z]/.test(password) ? styles.met : ''}`}>
          Al menos una minúscula
        </li>
        <li className={`${styles.requirement} ${password && /[A-Z]/.test(password) ? styles.met : ''}`}>
          Al menos una mayúscula
        </li>
        <li className={`${styles.requirement} ${password && /\d/.test(password) ? styles.met : ''}`}>
          Al menos un número
        </li>
        {showConfirmation && (
          <li className={`${styles.requirement} ${password && confirmPassword && password === confirmPassword ? styles.met : ''}`}>
            Contraseñas coinciden
          </li>
        )}
      </ul>
    </div>
  );
};
