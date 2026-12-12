'use client';

import { useEffect, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { ErrorBanner } from '@/components/ui/feedback';
import { ApiClientError } from '@/lib/api-client';
import {
  ADMIN_CANCELLATION_REASONS,
  CANCELLATION_REASON_LABELS,
  CLIENT_CANCELLATION_REASONS,
} from '@/lib/labels';
import type { CancellationReason, OrderDetail } from '@/models';
import { orderService, toastService } from '@/services';

export function CancelOrderDialog({
  orderId,
  orderNumber,
  open,
  isAdmin = false,
  onClose,
  onCancelled,
}: {
  orderId: string | null;
  orderNumber?: string;
  open: boolean;
  isAdmin?: boolean;
  onClose: () => void;
  onCancelled: (updated: OrderDetail) => void;
}) {
  const reasons = isAdmin ? ADMIN_CANCELLATION_REASONS : CLIENT_CANCELLATION_REASONS;
  const [reason, setReason] = useState<CancellationReason>('CUSTOMER_REQUEST');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason('CUSTOMER_REQUEST');
      setComment('');
      setError(null);
    }
  }, [open]);

  const commentRequired = reason === 'OTHER';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!orderId) return;
    if (commentRequired && !comment.trim()) {
      setError('Please provide a comment when selecting "Other".');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const updated = await orderService.cancel(orderId, {
        reason,
        comment: comment.trim() || null,
      });
      toastService.success(
        `Order ${updated.orderNumber} cancelled and stock restored.`,
        'Order cancelled',
      );
      onCancelled(updated);
      onClose();
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to cancel order.';
      setError(msg);
      toastService.error(msg, 'Cancellation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      title={orderNumber ? `Cancel Order ${orderNumber}` : 'Cancel Order'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-600">
          Cancelling this order will restore all reserved product stock.
        </p>

        {error && <ErrorBanner title="Cancellation failed" message={error} />}

        <div>
          <label htmlFor="cancel-reason" className="block text-sm font-medium text-slate-700">
            Cancellation reason
          </label>
          <Select
            id="cancel-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as CancellationReason)}
            className="mt-1"
          >
            {reasons.map((item) => (
              <option key={item} value={item}>
                {CANCELLATION_REASON_LABELS[item]}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="cancel-comment" className="block text-sm font-medium text-slate-700">
            Comment {commentRequired ? '(required)' : '(optional)'}
          </label>
          <textarea
            id="cancel-comment"
            rows={3}
            maxLength={500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Provide additional context..."
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Keep order
          </Button>
          <Button type="submit" variant="danger" disabled={submitting}>
            {submitting ? 'Cancelling...' : 'Confirm cancellation'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
