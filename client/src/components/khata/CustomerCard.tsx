import type { Customer } from '../../types/khata.types';
import { formatNepaliNumber } from '../../utils/numberFormat';

interface CustomerCardProps {
  customer: Customer;
  onClick: (customer: Customer) => void;
  isStarred?: boolean;
  onToggleStar?: (customerId: number) => void;
}

export default function CustomerCard({ customer, onClick, isStarred = false, onToggleStar }: CustomerCardProps) {
  const balance = parseFloat(customer.khata?.balance ?? '0');
  return (
    <div className="list-row" role="button" tabIndex={0} onClick={() => onClick(customer)} onKeyDown={(e) => e.key === 'Enter' && onClick(customer)}>
      <button type="button" className="w-8 text-xl text-amber-500" aria-label={isStarred ? 'Unstar customer' : 'Star customer'}
        onClick={(e) => { e.stopPropagation(); onToggleStar?.(customer.id); }}>{isStarred ? '★' : '☆'}</button>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{customer.name}</p>
        <p className="truncate text-sm text-text-secondary">{customer.phone}</p>
      </div>
      <p className={`font-bold ${balance > 0 ? 'text-red-500' : 'text-text-secondary'}`}>रु {formatNepaliNumber(balance)}</p>
    </div>
  );
}
