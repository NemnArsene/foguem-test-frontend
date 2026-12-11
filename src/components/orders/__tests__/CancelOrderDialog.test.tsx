import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CancelOrderDialog } from '../CancelOrderDialog';

describe('CancelOrderDialog', () => {
  it('requires a comment when OTHER reason is selected', async () => {
    const onCancelled = vi.fn();
    const onClose = vi.fn();

    render(
      <CancelOrderDialog
        orderId="order-1"
        orderNumber="ORD-2026-000001"
        open={true}
        isAdmin={false}
        onClose={onClose}
        onCancelled={onCancelled}
      />,
    );

    const select = screen.getByLabelText('Cancellation reason');
    fireEvent.change(select, { target: { value: 'OTHER' } });

    fireEvent.click(screen.getByRole('button', { name: 'Confirm cancellation' }));

    await waitFor(() => {
      expect(screen.getByText('Please provide a comment when selecting "Other".')).toBeInTheDocument();
    });
    expect(onCancelled).not.toHaveBeenCalled();
  });
});
