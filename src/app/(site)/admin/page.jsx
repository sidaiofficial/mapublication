import { Suspense } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AdminPage } from '@/views/AdminPage';
export default function Page() {
  return (
    <Suspense>
      <ProtectedRoute adminOnly>
        <AdminPage />
      </ProtectedRoute>
    </Suspense>
  );
}
