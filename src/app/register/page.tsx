'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ErrorBanner } from '@/components/ui/feedback';
import { useSession } from '@/hooks/useSession';
import { REGIONS, REGION_LABELS } from '@/lib/labels';
import type { ApiErrorPayload, Region, UserProfile } from '@/types/api';

const registerSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters').max(100),
  lastName: z.string().min(2, 'Last name must be at least 2 characters').max(100),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  phone: z.string().max(40).optional(),
  region: z.enum(REGIONS as [Region, ...Region[]], {
    required_error: 'Region is required',
  }),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, setUser } = useSession();
  const [serverError, setServerError] = useState<string | null>(null);

  const redirectTo = searchParams.get('redirect');

  useEffect(() => {
    if (user) {
      router.replace(redirectTo && redirectTo.startsWith('/') ? redirectTo : '/products');
    }
  }, [user, redirectTo, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { region: 'LITTORAL' },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const response = await fetch('/api/session/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = (await response.json()) as { user?: UserProfile } & Partial<ApiErrorPayload>;
      if (!response.ok || !data.user) {
        const details = data.details?.map((d) => `${d.field}: ${d.message}`).join(' · ');
        setServerError(details || data.message || 'Registration failed.');
        return;
      }

      setUser(data.user);
      const target = redirectTo && redirectTo.startsWith('/') ? redirectTo : '/products';
      router.push(target);
      router.refresh();
    } catch {
      setServerError('Network error while creating your account. Please try again.');
    }
  };

  return (
    <div className="mx-auto mt-6 max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <h1 className="text-xl font-bold text-slate-900">Create a client account</h1>
      <p className="mt-1 text-sm text-slate-600">Register to place and track orders.</p>

      {serverError && <ErrorBanner title="Registration failed" message={serverError} className="mt-4" />}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="firstName" className="block text-sm font-medium text-slate-700">
              First name
            </label>
            <Input id="firstName" className="mt-1" {...register('firstName')} />
            {errors.firstName && <p className="mt-1 text-xs text-red-600">{errors.firstName.message}</p>}
          </div>
          <div>
            <label htmlFor="lastName" className="block text-sm font-medium text-slate-700">
              Last name
            </label>
            <Input id="lastName" className="mt-1" {...register('lastName')} />
            {errors.lastName && <p className="mt-1 text-xs text-red-600">{errors.lastName.message}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            Email
          </label>
          <Input id="email" type="email" autoComplete="email" className="mt-1" {...register('email')} />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Password
          </label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            className="mt-1"
            {...register('password')}
          />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
              Phone (optional)
            </label>
            <Input id="phone" type="tel" className="mt-1" {...register('phone')} />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
          </div>
          <div>
            <label htmlFor="region" className="block text-sm font-medium text-slate-700">
              Region
            </label>
            <Select id="region" className="mt-1" {...register('region')}>
              {REGIONS.map((region) => (
                <option key={region} value={region}>
                  {REGION_LABELS[region]}
                </option>
              ))}
            </Select>
            {errors.region && <p className="mt-1 text-xs text-red-600">{errors.region.message}</p>}
          </div>
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link
          href={redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : '/login'}
          className="font-semibold text-slate-900 underline underline-offset-2"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-6 h-96 max-w-lg animate-pulse rounded-xl bg-slate-200" />}>
      <RegisterForm />
    </Suspense>
  );
}
