'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ErrorBanner } from '@/components/ui/feedback';
import { useSession } from '@/hooks/useSession';
import { ApiClientError } from '@/lib/api-client';
import { authService, toastService } from '@/services';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, setUser } = useSession();
  const [serverError, setServerError] = useState<string | null>(null);

  const redirectTo = searchParams.get('redirect');
  const isExpired = searchParams.get('expired') === '1';

  useEffect(() => {
    if (user) {
      const fallback = user.role === 'ADMIN' ? '/admin/orders' : '/products';
      router.replace(redirectTo && redirectTo.startsWith('/') ? redirectTo : fallback);
    }
  }, [user, redirectTo, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const loggedUser = await authService.login(values);
      setUser(loggedUser);
      toastService.success(`Welcome back, ${loggedUser.firstName}!`, 'Signed in');
      const fallback = loggedUser.role === 'ADMIN' ? '/admin/orders' : '/products';
      const target = redirectTo && redirectTo.startsWith('/') ? redirectTo : fallback;
      router.push(target);
      router.refresh();
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Network error while signing in.';
      setServerError(msg);
      toastService.error(msg, 'Sign in failed');
    }
  };

  return (
    <div className="mx-auto mt-8 max-w-md rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs">
      <h1 className="text-xl font-bold text-slate-900">Sign in to Orderly</h1>
      <p className="mt-1 text-sm text-slate-600">Access your orders or manage the catalog.</p>

      {isExpired && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Your session has expired. Please sign in again.
        </div>
      )}

      {serverError && <ErrorBanner title="Sign in failed" message={serverError} className="mt-4" />}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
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
            autoComplete="current-password"
            className="mt-1"
            {...register('password')}
          />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full rounded-full bg-neutral-900 hover:bg-neutral-800">
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        New customer?{' '}
        <Link
          href={redirectTo ? `/register?redirect=${encodeURIComponent(redirectTo)}` : '/register'}
          className="font-semibold text-slate-900 underline underline-offset-2"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-8 h-80 max-w-md animate-pulse rounded-2xl bg-stone-200" />}>
      <LoginForm />
    </Suspense>
  );
}
