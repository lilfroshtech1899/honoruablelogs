import { usePaystackPayment } from 'react-paystack';

interface PaystackCheckoutProps {
  email: string;
  amount: number;
  onSuccess: (response: any) => void;
  onClose: () => void;
  reference?: string;
  className?: string;
  disabled?: boolean;
  children: React.ReactNode;
}

function generateReference(): string {
  return `REF-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`;
}

export default function PaystackCheckout({
  email, amount, onSuccess, onClose, reference, className = '', disabled, children,
}: PaystackCheckoutProps) {
  const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY as string;

  const config = {
    publicKey,
    email,
    amount: amount * 100,
    currency: 'NGN' as const,
    reference: reference || generateReference(),
  };

  const initializePayment = usePaystackPayment(config);

  return (
    <button
      type="button"
      disabled={disabled || !publicKey || publicKey === 'your_live_public_key_here'}
      className={className}
      onClick={() => initializePayment({ onSuccess, onClose })}
    >
      {children}
    </button>
  );
}
