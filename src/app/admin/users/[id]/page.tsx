'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Save, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { useSession } from '@/hooks/useSession';
import { ApiClientError } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { REGIONS, REGION_LABELS } from '@/lib/labels';
import type { Region, UserAuthorizationItem, UserDetail } from '@/models';
import { toastService, userService } from '@/services';

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const { user: currentUser } = useSession();

  const [userDetail, setUserDetail] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState<Region>('LITTORAL');
  const [enabled, setEnabled] = useState(true);
  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(new Set());

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const applyUserDetail = useCallback((detail: UserDetail) => {
    setUserDetail(detail);
    setFirstName(detail.firstName);
    setLastName(detail.lastName);
    setPhone(detail.phone ?? '');
    if (detail.region) setRegion(detail.region);
    setEnabled(detail.enabled);
    setSelectedCodes(
      new Set(detail.authorizations.filter((auth) => auth.assigned).map((auth) => auth.code)),
    );
  }, []);

  const loadUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const detail = await userService.getById(params.id);
      applyUserDetail(detail);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load user details.');
    } finally {
      setLoading(false);
    }
  }, [params.id, applyUserDetail]);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const groupedAuthorizations = useMemo(() => {
    if (!userDetail) return [];
    const groups = new Map<string, UserAuthorizationItem[]>();
    for (const item of userDetail.authorizations) {
      const existing = groups.get(item.resource) ?? [];
      existing.push(item);
      groups.set(item.resource, existing);
    }
    return Array.from(groups.entries());
  }, [userDetail]);

  const toggleAuthorization = (code: string) => {
    setSaveSuccess(null);
    setSelectedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  };

  const resetToRoleDefaults = () => {
    if (!userDetail) return;
    setSaveSuccess(null);
    setSelectedCodes(
      new Set(userDetail.authorizations.filter((auth) => auth.roleDefault).map((auth) => auth.code)),
    );
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userDetail) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);
    try {
      const updated = await userService.update(userDetail.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: userDetail.role === 'CLIENT' ? phone.trim() || null : null,
        region: userDetail.role === 'CLIENT' ? region : null,
        enabled,
        authorizationCodes: Array.from(selectedCodes),
      });
      applyUserDetail(updated);
      const successMsg = 'User profile and authorizations updated successfully.';
      setSaveSuccess(successMsg);
      toastService.success(successMsg, 'User saved');
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to update user.';
      setSaveError(msg);
      toastService.error(msg, 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <SkeletonRow className="h-96 rounded-xl" />;
  }

  if (error || !userDetail) {
    return (
      <div className="space-y-4">
        <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back to users
        </Link>
        <ErrorBanner message={error ?? 'User not found.'} onRetry={() => void loadUser()} />
      </div>
    );
  }

  const isSelf = currentUser?.id === userDetail.id;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" /> Back to users
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{userDetail.fullName}</h1>
            <Badge variant={userDetail.role === 'ADMIN' ? 'default' : 'neutral'}>{userDetail.role}</Badge>
            <Badge variant={userDetail.enabled ? 'success' : 'danger'}>
              {userDetail.enabled ? 'Active' : 'Disabled'}
            </Badge>
          </div>
          <p className="text-sm text-slate-600">
            {userDetail.email} · Created {formatDateTime(userDetail.createdAt)} · Updated {formatDateTime(userDetail.updatedAt)}
          </p>
        </div>
      </div>

      {saveError && <ErrorBanner title="Update failed" message={saveError} />}
      {saveSuccess && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          {saveSuccess}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Profile & Account Status</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="user-firstName" className="block text-sm font-medium text-slate-700">
                First name
              </label>
              <Input
                id="user-firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                minLength={2}
                className="mt-1"
              />
            </div>

            <div>
              <label htmlFor="user-lastName" className="block text-sm font-medium text-slate-700">
                Last name
              </label>
              <Input
                id="user-lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                minLength={2}
                className="mt-1"
              />
            </div>

            {userDetail.role === 'CLIENT' && (
              <>
                <div>
                  <label htmlFor="user-phone" className="block text-sm font-medium text-slate-700">
                    Phone
                  </label>
                  <Input
                    id="user-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label htmlFor="user-region" className="block text-sm font-medium text-slate-700">
                    Region
                  </label>
                  <Select
                    id="user-region"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as Region)}
                    className="mt-1"
                  >
                    {REGIONS.map((item) => (
                      <option key={item} value={item}>
                        {REGION_LABELS[item]}
                      </option>
                    ))}
                  </Select>
                </div>
              </>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            <input
              id="user-enabled"
              type="checkbox"
              checked={enabled}
              disabled={isSelf}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900"
            />
            <label htmlFor="user-enabled" className="text-sm font-medium text-slate-700">
              Account enabled {isSelf && <span className="text-xs text-slate-500">(cannot disable your own account)</span>}
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <ShieldCheck className="h-4 w-4" />
                User Authorizations ({selectedCodes.size} assigned)
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Grant or revoke individual permissions. Changes take effect immediately on the user&apos;s next request.
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={resetToRoleDefaults}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to {userDetail.role} defaults
            </Button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {groupedAuthorizations.map(([resourceName, authItems]) => (
              <div key={resourceName} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">{resourceName}</h3>
                <div className="mt-3 space-y-3">
                  {authItems.map((auth) => {
                    const checked = selectedCodes.has(auth.code);
                    return (
                      <label
                        key={auth.code}
                        className="flex cursor-pointer items-start gap-2.5 rounded-md border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAuthorization(auth.code)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold text-slate-900">{auth.label}</span>
                            {auth.roleDefault && (
                              <Badge variant="neutral" className="text-[10px]">Default</Badge>
                            )}
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                            {auth.key} · {auth.code}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">{auth.description}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link href="/admin/users">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving changes...' : 'Save User & Authorizations'}
          </Button>
        </div>
      </form>
    </div>
  );
}
