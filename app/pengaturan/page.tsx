import { Suspense } from 'react';
import SettingsView from '@/components/SettingsView';

export const metadata = { title: 'Pengaturan' };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SettingsView />
    </Suspense>
  );
}
