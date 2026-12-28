import { Suspense } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardPage } from '@/views/DashboardPage';
export default function Page() {
  return (
    <Suspense>
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>
    </Suspense>
  );
}
