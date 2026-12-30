import { FaCheck } from 'react-icons/fa';
import { formatDateTime, statusLabel } from '../../app/orders';

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

// A row from 640px, a column on phones. The line fills when the status moves on while the page is open.
// Only the order time is stored, so the other steps show no time.
export default function OrderTimeline({ order }) {
  const reached = Math.max(0, STEPS.indexOf(order.status));
  return (
    <ol aria-label="Order progress" className="sm:flex">
      {STEPS.map((step, index) => {
        const done = index <= reached;
        return (
          <li key={step} aria-current={index === reached ? 'step' : undefined} className="relative flex gap-4 pb-7 last:pb-0 sm:block sm:flex-1 sm:pb-0 sm:text-center">
            {index < STEPS.length - 1 && (
              <span aria-hidden="true" className="absolute bottom-0 left-[13px] top-0 w-0.5 bg-neutral-300 sm:bottom-auto sm:left-1/2 sm:top-[13px] sm:h-0.5 sm:w-full">
                <span className={`block h-full w-full origin-top bg-brand transition-transform duration-500 ease-out sm:origin-left ${index < reached ? 'scale-100' : 'scale-y-0 sm:scale-x-0 sm:scale-y-100'}`} />
              </span>
            )}
            <span aria-hidden="true" className={`relative flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 text-xs transition-colors delay-300 duration-200 sm:mx-auto ${done ? 'border-brand bg-brand text-white' : 'border-neutral-300 bg-white'}`}>
              {done && <FaCheck />}
            </span>
            <span className="block pt-0.5 sm:px-1 sm:pt-2.5">
              <span className={`block text-[15px] ${index === reached ? 'font-medium' : done ? '' : 'text-neutral-600'}`}>
                {step === 'pending' ? 'Placed' : statusLabel(step)}
                <span className="sr-only">{done ? ', done' : ', not yet'}</span>
              </span>
              {step === 'pending' && <span className="mt-0.5 block text-[13px] text-neutral-600">{formatDateTime(order.createdAt)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
