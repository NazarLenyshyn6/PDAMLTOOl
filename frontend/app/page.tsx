'use client';

import { useEffect } from 'react';

export default function Home() {
  useEffect(() => {
    // Redirect directly to chat
    window.location.href = '/chat';
  }, []);

  return null;
}