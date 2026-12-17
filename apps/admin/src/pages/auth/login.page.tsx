import { zodResolver } from '@hookform/resolvers/zod';
import {
  ApiError,
  useAdminLogin,
  useBootstrapMasterAdminMutation,
  useBootstrapStatusQuery,
} from '@org/internal-sdk';
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  notify,
  PasswordInput,
} from '@org/ui';
import { ShieldCheck } from 'lucide-react';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthLayout } from '../../layout/auth-layout';

const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const masterAdminSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(50, 'Name must be at most 50 characters'),
    email: z
      .string()
      .min(1, 'Email is required')
      .email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type MasterAdminFormValues = z.infer<typeof masterAdminSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const loginMutation = useAdminLogin();
  const bootstrapMutation = useBootstrapMasterAdminMutation();
  const { data: bootstrapStatus } = useBootstrapStatusQuery();

  const canBootstrap = bootstrapStatus?.canBootstrap === true;
  const [mode, setMode] = React.useState<'login' | 'bootstrap'>('login');
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (canBootstrap) {
      setMode('bootstrap');
    } else if (bootstrapStatus && !bootstrapStatus.canBootstrap) {
      setMode('login');
    }
  }, [canBootstrap, bootstrapStatus]);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const masterForm = useForm<MasterAdminFormValues>({
    resolver: zodResolver(masterAdminSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onLoginSubmit = (values: LoginFormValues) => {
    setErrorMessage(null);
    loginMutation.mutate(values, {
      onSuccess: () => {
        navigate('/dashboard');
      },
      onError: (err) => {
        if (err instanceof ApiError) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage(
            err.message ||
              'Failed to sign in. Administrator privileges required.',
          );
        }
      },
    });
  };

  const onBootstrapSubmit = (values: MasterAdminFormValues) => {
    setErrorMessage(null);
    bootstrapMutation.mutate(
      {
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      },
      {
        onSuccess: () => {
          notify.success(
            'Master Admin Created',
            'Your initial administrator account is ready.',
          );
          navigate('/dashboard');
        },
        onError: (err) => {
          const msg =
            err instanceof ApiError
              ? err.message
              : err.message || 'Failed to create master admin.';
          setErrorMessage(msg);
          notify.error('Setup Failed', msg);
        },
      },
    );
  };

  if (canBootstrap && mode === 'bootstrap') {
    return (
      <AuthLayout>
        <Card
          title="Create Master Admin"
          description="No users exist yet. Provision the initial administrator account."
          className="w-full max-w-sm bg-white border border-zinc-200/80 rounded-xl p-6 shadow-xs text-zinc-900"
        >
          <div className="mb-4 flex items-center gap-2">
            <Badge variant="warning" className="gap-1">
              <ShieldCheck className="w-3 h-3" />
              INITIAL SETUP &bull; 0 USERS
            </Badge>
          </div>

          <form
            onSubmit={masterForm.handleSubmit(onBootstrapSubmit)}
            className="space-y-4"
          >
            {errorMessage && (
              <Alert variant="error" title="Setup Error">
                {errorMessage}
              </Alert>
            )}

            <Input
              label="Full name"
              placeholder="Manikanta Mamidi"
              type="text"
              autoComplete="name"
              error={masterForm.formState.errors.name?.message}
              className="rounded-lg text-[13px]"
              {...masterForm.register('name')}
            />

            <Input
              label="Admin email address"
              placeholder="admin@example.com"
              type="email"
              autoComplete="email"
              error={masterForm.formState.errors.email?.message}
              className="rounded-lg text-[13px]"
              {...masterForm.register('email')}
            />

            <PasswordInput
              label="Password (min 8 chars)"
              placeholder="••••••••"
              autoComplete="new-password"
              error={masterForm.formState.errors.password?.message}
              className="rounded-lg text-[13px]"
              {...masterForm.register('password')}
            />

            <PasswordInput
              label="Confirm password"
              placeholder="••••••••"
              autoComplete="new-password"
              error={masterForm.formState.errors.confirmPassword?.message}
              className="rounded-lg text-[13px]"
              {...masterForm.register('confirmPassword')}
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2 font-medium text-[13px]"
              isLoading={bootstrapMutation.isPending}
            >
              Create Master Admin
            </Button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setMode('login');
                }}
                className="text-[11px] text-zinc-500 hover:text-zinc-900 underline underline-offset-2 cursor-pointer"
              >
                Switch to Admin Sign In
              </button>
            </div>
          </form>
        </Card>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <Card
        title="Admin Sign In"
        description="Enter administrator credentials to access the console"
        className="w-full max-w-sm bg-white border border-zinc-200/80 rounded-xl p-6 shadow-xs text-zinc-900"
      >
        <form
          onSubmit={loginForm.handleSubmit(onLoginSubmit)}
          className="space-y-4"
        >
          {errorMessage && (
            <Alert variant="error" title="Authentication Error">
              {errorMessage}
            </Alert>
          )}

          <Input
            label="Email address"
            placeholder="admin@example.com"
            type="email"
            autoComplete="email"
            error={loginForm.formState.errors.email?.message}
            className="rounded-lg text-[13px]"
            {...loginForm.register('email')}
          />

          <PasswordInput
            label="Password"
            placeholder="••••••••"
            autoComplete="current-password"
            error={loginForm.formState.errors.password?.message}
            className="rounded-lg text-[13px]"
            {...loginForm.register('password')}
          />

          <Button
            type="submit"
            variant="primary"
            className="w-full mt-2 font-medium text-[13px]"
            isLoading={loginMutation.isPending}
          >
            Sign in as Admin
          </Button>

          {canBootstrap && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setMode('bootstrap');
                }}
                className="text-[11px] font-medium text-amber-700 hover:text-amber-900 underline underline-offset-2 cursor-pointer"
              >
                No users registered yet — Create Master Admin
              </button>
            </div>
          )}
        </form>
      </Card>
    </AuthLayout>
  );
}
