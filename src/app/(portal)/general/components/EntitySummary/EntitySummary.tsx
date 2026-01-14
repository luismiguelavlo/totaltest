import React from "react";
import styles from "./EntitySummary.module.scss";
import { VehicleData, PropertyData } from "@/types/validity.types";

interface VehicleSummaryProps { vehicle: VehicleData }
interface PropertySummaryProps { property: PropertyData }

const VehicleSummary: React.FC<VehicleSummaryProps> = ({ vehicle }) => {
  const m = vehicle.meta ?? {};
  
  return (
    <div className={styles.dataContainer}>
      { (m.department || m.city) && (
        <div className={styles.lineContainer}>
          {m.department && <div className={styles.line}>{m.department}</div>}
          {m.city && <div className={styles.line}>{m.city}</div>}
        </div>
      )}
      { (m.make || m.year) && (
        <div className={styles.lineContainer}>
          {m.make && <div className={styles.line}>{m.make}</div>}
          {m.year && <div className={styles.line}>{m.year}</div>}
        </div>
      )}
      { (m.kind || m.cc) && (
        <div className={styles.lineContainer}>
          {m.kind && <div className={styles.line}>{m.kind}</div>}
          {m.cc && <div className={styles.line}>{m.cc}</div>}
        </div>
      )}
    </div>
  );
};

const PropertySummary: React.FC<PropertySummaryProps> = ({ property }) => {
  const m = property.meta ?? {};
  return (
   
      <div className={styles.dataContainer}>
        { (m.department || m.city) && (
          <div className={styles.lineContainer}>
            {m.department && <div className={styles.line}>{m.department}</div>}
            {m.city && <div className={styles.line}>{m.city}</div>}
          </div>
        )}
        { m.address && (
          <div className={styles.lineContainer}>
            <div className={styles.line}>{m.address}</div>
          </div>
        )}
      </div>
  
  );
};

const EntitySummary = { Vehicle: VehicleSummary, Property: PropertySummary };

export default EntitySummary;


