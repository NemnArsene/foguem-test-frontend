import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrderStatusBadge } from '../OrderStatusBadge';

describe('OrderStatusBadge', () => {
  it('renders mapped status labels for known codes', () => {
    const { rerender } = render(<OrderStatusBadge code={200} />);
    expect(screen.getByText('Pending')).toBeInTheDocument();

    rerender(<OrderStatusBadge code={300} />);
    expect(screen.getByText('Paid')).toBeInTheDocument();

    rerender(<OrderStatusBadge code={400} />);
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('renders Unknown fallback for unmapped status codes', () => {
    render(<OrderStatusBadge code={999} />);
    expect(screen.getByText('Unknown')).toBeInTheDocument();
  });
});
