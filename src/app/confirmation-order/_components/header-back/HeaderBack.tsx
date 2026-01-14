"use client";
import styles from "./HeaderBack.module.scss";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { useDispatch } from "react-redux";
import { resetSearchResults, resetValidityState } from "@/store";

const HeaderBack = () => {
  const router = useRouter();
  const dispatch = useDispatch(); 

  const handleBack = () => {
    dispatch(resetSearchResults());
    dispatch(resetValidityState());
    router.back(); 
  };

  return (
    <header className={styles.header}>
      <div className={styles.headerBackContainer}>
      <div className="-ml-5"> 
        <Navbar
        showTitle={false}
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Volver"
        onBack={handleBack}
      />
      </div>
        <p className={styles.title}>Resumen de pago</p>
      </div>
    </header>
  );
};

export default HeaderBack;
