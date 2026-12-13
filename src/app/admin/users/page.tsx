'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Trash2,
  Eye,
  FileSpreadsheet,
  FileText,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { useSession } from '@/hooks/useSession';
import { ApiClientError } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { formatRegionLabel } from '@/lib/labels';
import type { PageResponse, UserRole, UserSummary } from '@/models';
import { toastService, userService } from '@/services';

export default function AdminUsersPage() {
  const { user: currentUser } = useSession();
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [role, setRole] = useState<'' | UserRole>('');
  const [page, setPage] = useState(0);

  const [data, setData] = useState<PageResponse<UserSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'xlsx' | 'pdf' | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await userService.list({
        search: appliedSearch || undefined,
        role: role || undefined,
        page,
        size: 10,
        sort: 'createdAt,desc',
      });
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, role, page]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      const email = deleteTarget.email;
      await userService.delete(deleteTarget.id);
      setDeleteTarget(null);
      toastService.success(`User ${email} removed.`, 'User deleted');
      await fetchUsers();
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to delete user.';
      setActionError(msg);
      toastService.error(msg, 'Delete failed');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    setActionError(null);
    setExportingFormat(format);
    try {
      await userService.exportFile(format, {
        search: appliedSearch || undefined,
        role: role || undefined,
      });
      toastService.success(`Users ${format.toUpperCase()} export downloaded.`);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Export failed.';
      setActionError(msg);
      toastService.error(msg, 'Export failed');
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Users</h1>
          <p className="mt-1 text-sm text-slate-600">Search registered clients and administrators.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={exportingFormat !== null}
            onClick={() => void handleExport('xlsx')}
          >
            {exportingFormat === 'xlsx' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            {exportingFormat === 'xlsx' ? 'Exporting Excel...' : 'Export Excel'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={exportingFormat !== null}
            onClick={() => void handleExport('pdf')}
          >
            {exportingFormat === 'pdf' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {exportingFormat === 'pdf' ? 'Exporting PDF...' : 'Export PDF'}
          </Button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(0);
          setAppliedSearch(search.trim());
        }}
        className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="w-44">
          <Select
            aria-label="Filter by role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as '' | UserRole);
              setPage(0);
            }}
          >
            <option value="">All roles</option>
            <option value="CLIENT">CLIENT</option>
            <option value="ADMIN">ADMIN</option>
          </Select>
        </div>

        <Button type="submit">Search</Button>
        {(appliedSearch || role) && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSearch('');
              setAppliedSearch('');
              setRole('');
              setPage(0);
            }}
          >
            Reset
          </Button>
        )}
      </form>

      {actionError && <ErrorBanner title="Action failed" message={actionError} />}
      {error && <ErrorBanner message={error} onRetry={() => void fetchUsers()} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonRow key={idx} className="h-12" />
          ))}
        </div>
      ) : data && data.content.length === 0 ? (
        <EmptyState title="No users found" description="No users match your search criteria." />
      ) : (
        data && (
          <>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Region</th>
                    <th className="px-4 py-3">Created at</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.content.map((item) => {
                    const isSelf = currentUser?.id === item.id;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          <Link href={`/admin/users/${item.id}`} className="hover:underline">
                            {item.fullName}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{item.email}</td>
                        <td className="px-4 py-3">
                          <Badge variant={item.role === 'ADMIN' ? 'default' : 'neutral'}>{item.role}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={item.enabled ? 'success' : 'danger'}>
                            {item.enabled ? 'Active' : 'Disabled'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{formatRegionLabel(item.region)}</td>
                        <td className="px-4 py-3 text-slate-600">{formatDateTime(item.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link href={`/admin/users/${item.id}`}>
                              <Button variant="outline" size="sm">
                                <Eye className="h-3.5 w-3.5" />
                                Details / Edit
                              </Button>
                            </Link>
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={isSelf}
                              title={isSelf ? 'You cannot delete your own account' : 'Delete user'}
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
              <span>
                Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} users)
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={data.first} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.last || data.totalPages === 0}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )
      )}

      <Dialog
        open={deleteTarget !== null}
        title="Delete User"
        onClose={() => setDeleteTarget(null)}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to soft-delete{' '}
            <span className="font-semibold text-slate-900">{deleteTarget?.email}</span>? They will immediately lose
            API access.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Confirm delete'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
