'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

/** The old address of the archive, kept so shared links still work */
export default function OldArchive() {
  const router = useRouter();
  useEffect(() => router.replace('/archive'), [router]);

  return (
    <p className="p-10">
      This page has moved to <Link href="/archive">the archive</Link>.
    </p>
  );
}
