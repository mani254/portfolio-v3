'use client';

import { Suspense, useEffect, useState } from 'react';
import { useAuth } from '@org/internal-sdk';
import { sanitizeRedirectPath } from '@org/shared';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

function GoogleCallbackContent() {
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshSession } = useAuth();

  useEffect(() => {
    const handleCallback = async () => {
      const errorParam = searchParams.get('error');
      const redirect = sanitizeRedirectPath(searchParams.get('redirect'));

      if (errorParam) {
        setError('Google authentication failed. Please try again.');
        return;
      }

      try {
        const user = await refreshSession();
        if (!user) {
          setError('Unable to verify your Google session. Please try again.');
          return;
        }
        router.replace(redirect);
      } catch {
        setError('Failed to complete Google authentication.');
      }
    };

    void handleCallback();
  }, [searchParams, router, refreshSession]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-md p-8 rounded-3xl border border-border bg-card/50 backdrop-blur-sm shadow-2xl text-center flex flex-col items-center gap-6"
    >
      {!error ? (
        <>
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
            <Loader2 className="h-12 w-12 text-primary animate-spin relative" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight">Authenticating</h1>
            <p className="text-sm text-muted-foreground">
              Completing your secure sign-in with Google...
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center text-destructive mb-2">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight">
              Authentication Failed
            </h1>
            <p className="text-sm text-destructive font-medium bg-destructive/10 py-2 px-4 rounded-lg">
              {error}
            </p>
          </div>
          <Button
            onClick={() => router.push('/login')}
            className="h-11 px-8 rounded-xl font-semibold transition-all group"
          >
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Login
          </Button>
        </>
      )}
    </motion.div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Suspense fallback={<Loader2 className="h-8 w-8 animate-spin text-primary" />}>
        <GoogleCallbackContent />
      </Suspense>
    </div>
  );
}
