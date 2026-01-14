// hooks/usePaymentNavigation.ts
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/store";

export const usePaymentNavigation = () => {
  const router = useRouter();
  const summary = useSelector((state: RootState) => state.cartSummary);

  const handlePayment = () => {
    const selectedMethod = summary.selectedPaymentMethod;
    if (selectedMethod?.id === "physical") {
      router.push("/request-appointment");
    } else {
      router.push("/confirmation-payment");
    }
  };

  return { handlePayment };
};