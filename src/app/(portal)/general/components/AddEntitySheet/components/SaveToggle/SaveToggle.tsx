import React from "react";

type SaveToggleProps = {
  inputId: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  containerClass: string;
  labelBefore?: string;
  labelAfter?: string;
};

const SaveToggle: React.FC<React.PropsWithChildren<SaveToggleProps>> = ({
  inputId,
  checked,
  onChange,
  containerClass,
  labelBefore,
  labelAfter,
  children,
}) => {
  return (
    <div className={containerClass}>
      {labelBefore ? <label htmlFor={inputId} style={{ color: '#B3B3B3', fontFamily: 'Urbanist', fontSize: '14px' }}>{labelBefore}</label> : null}
      {children}
      {labelAfter ? <label htmlFor={inputId} style={{ color: '#B3B3B3', fontSize: 12 }}>{labelAfter}</label> : null}
    </div>
  );
};

export default SaveToggle;


