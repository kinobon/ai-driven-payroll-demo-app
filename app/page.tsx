'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

type AuthUser = {
  loginId: string;
  displayName: string;
  role: 'payroll_admin' | 'viewer';
};

type Employee = {
  id: string;
  code: string;
  fullName: string;
  department: string;
  baseSalary: number;
  currency: 'USD' | 'EUR' | 'JPY';
  hireDate: string;
  isActive: boolean;
};

type PayrollComponent = { name: string; amount: number };

type PayrollRun = {
  id: string;
  employeeId: string;
  periodStart: string;
  periodEnd: string;
  grossPay: number;
  netPay: number;
  generatedAt: string;
  deductions: PayrollComponent[];
};

export default function HomePage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>([]);
  const [authError, setAuthError] = useState<string>('');
  const [globalError, setGlobalError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [loginForm, setLoginForm] = useState({ loginId: '', password: '' });
  const [periodStart, setPeriodStart] = useState<string>('');
  const [periodEnd, setPeriodEnd] = useState<string>('');

  useEffect(() => {
    const storedToken = window.localStorage.getItem('payrollToken');
    if (storedToken) {
      setToken(storedToken);
    }
  }, []);

  const loadPayroll = useCallback(
    async (authToken: string, employeeId: string) => {
      if (!employeeId) return;
      const response = await fetch(`/api/employees/${employeeId}/payroll`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!response.ok) {
        throw new Error('Failed to load payroll runs');
      }
      const data = (await response.json()) as { payrollRuns: PayrollRun[] };
      setPayrollRuns(data.payrollRuns);
    },
    [],
  );

  const loadEmployees = useCallback(
    async (authToken: string) => {
      const response = await fetch('/api/employees', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to load employees');
      }
      const data = (await response.json()) as { employees: Employee[] };
      setEmployees(data.employees);
      if (data.employees.length > 0) {
        const defaultEmployee = data.employees[0]?.id ?? '';
        setSelectedEmployeeId((prev) => prev || defaultEmployee);
        if (defaultEmployee) {
          await loadPayroll(authToken, defaultEmployee);
        }
      }
    },
    [loadPayroll],
  );

  const handleLogout = useCallback(() => {
    setToken(null);
    setUser(null);
    setEmployees([]);
    setPayrollRuns([]);
    setSelectedEmployeeId('');
    window.localStorage.removeItem('payrollToken');
  }, []);

  useEffect(() => {
    if (!token) {
      handleLogout();
      return;
    }

    const fetchSession = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!response.ok) {
          throw new Error('Session expired');
        }
        const data = (await response.json()) as { user: AuthUser };
        setUser(data.user);
        await loadEmployees(token);
      } catch (error) {
        handleLogout();
        setAuthError((error as Error).message ?? 'Authentication failed');
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [token, loadEmployees, handleLogout]);

  useEffect(() => {
    if (!selectedEmployeeId || !token) return;
    const selectedEmployee = employees.find(
      (emp) => emp.id === selectedEmployeeId,
    );
    if (selectedEmployee) {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setPeriodStart(firstDay.toISOString().slice(0, 10));
      setPeriodEnd(lastDay.toISOString().slice(0, 10));
    }

    loadPayroll(token, selectedEmployeeId).catch((error) => {
      setGlobalError((error as Error).message);
    });
  }, [selectedEmployeeId, token, employees, loadPayroll]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    setGlobalError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginForm),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? 'Login failed');
      }

      const authToken = data.token as string;
      const authUser = data.user as AuthUser;
      setToken(authToken);
      setUser(authUser);
      window.localStorage.setItem('payrollToken', authToken);
      await loadEmployees(authToken);
    } catch (error) {
      setAuthError((error as Error).message ?? 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const runPayroll = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || !selectedEmployeeId) return;
    setGlobalError('');
    setLoading(true);
    try {
      const response = await fetch(
        `/api/employees/${selectedEmployeeId}/payroll`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ periodStart, periodEnd }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? 'Failed to run payroll');
      }
      await loadPayroll(token, selectedEmployeeId);
    } catch (error) {
      setGlobalError((error as Error).message ?? 'Failed to run payroll');
    } finally {
      setLoading(false);
    }
  };

  const selectedEmployee = useMemo(
    () => employees.find((emp) => emp.id === selectedEmployeeId) ?? null,
    [employees, selectedEmployeeId],
  );

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
        <header className="flex flex-col gap-2 border-b border-slate-200 pb-6">
          <h1 className="text-2xl font-semibold text-slate-900">
            AI-Driven Payroll Demo
          </h1>
          <p className="text-sm text-slate-600">
            Manage payroll runs securely with a Next.js + Hono + Drizzle stack.
          </p>
          {user ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
              <span>
                Signed in as{' '}
                <strong className="font-medium">{user.displayName}</strong> (
                {user.role === 'payroll_admin' ? 'Admin' : 'Viewer'})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded border border-slate-300 px-3 py-1 text-xs font-medium hover:bg-slate-200"
              >
                Logout
              </button>
            </div>
          ) : null}
          {authError ? (
            <p className="text-sm text-red-600">{authError}</p>
          ) : null}
          {globalError ? (
            <p className="text-sm text-red-600">{globalError}</p>
          ) : null}
        </header>

        {!user ? (
          <section className="mx-auto w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">
              Sign in
            </h2>
            <form className="flex flex-col gap-4" onSubmit={handleLogin}>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-slate-700">Login ID</span>
                <input
                  className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
                  value={loginForm.loginId}
                  onChange={(event) =>
                    setLoginForm((prev) => ({
                      ...prev,
                      loginId: event.target.value,
                    }))
                  }
                  autoComplete="username"
                  required
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-slate-700">Password</span>
                <input
                  type="password"
                  className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
                  value={loginForm.password}
                  onChange={(event) =>
                    setLoginForm((prev) => ({
                      ...prev,
                      password: event.target.value,
                    }))
                  }
                  autoComplete="current-password"
                  required
                />
              </label>
              <button
                type="submit"
                className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-70"
                disabled={loading}
              >
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
              <p className="text-xs text-slate-500">
                Demo credentials: admin / password123
              </p>
            </form>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
            <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">
                  Employee Directory
                </h2>
                <span className="text-xs text-slate-500">
                  {employees.length} employees
                </span>
              </div>
              <div className="overflow-hidden rounded border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-left">Name</th>
                      <th className="px-3 py-2 text-left">Department</th>
                      <th className="px-3 py-2 text-right">Base Salary</th>
                      <th className="px-3 py-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {employees.map((employee) => (
                      <tr
                        key={employee.id}
                        className={`cursor-pointer transition hover:bg-slate-100 ${
                          employee.id === selectedEmployeeId
                            ? 'bg-slate-100/70'
                            : ''
                        }`}
                        onClick={() => setSelectedEmployeeId(employee.id)}
                      >
                        <td className="px-3 py-2">
                          <div className="font-medium text-slate-900">
                            {employee.fullName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {employee.code}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {employee.department}
                        </td>
                        <td className="px-3 py-2 text-right font-medium text-slate-900">
                          {employee.currency}{' '}
                          {employee.baseSalary.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-medium ${
                              employee.isActive
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {employee.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {employees.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-sm text-slate-500"
                        >
                          No employees found.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-3 text-lg font-semibold text-slate-900">
                  Payroll Actions
                </h2>
                {selectedEmployee ? (
                  <form className="flex flex-col gap-4" onSubmit={runPayroll}>
                    <div>
                      <div className="text-sm font-medium text-slate-800">
                        {selectedEmployee.fullName}
                      </div>
                      <div className="text-xs text-slate-500">
                        Base salary {selectedEmployee.currency}{' '}
                        {selectedEmployee.baseSalary.toLocaleString()}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <label className="flex flex-col gap-1">
                        <span className="text-slate-700">Period Start</span>
                        <input
                          type="date"
                          value={periodStart}
                          onChange={(event) =>
                            setPeriodStart(event.target.value)
                          }
                          className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
                          required
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-slate-700">Period End</span>
                        <input
                          type="date"
                          value={periodEnd}
                          onChange={(event) => setPeriodEnd(event.target.value)}
                          className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
                          required
                        />
                      </label>
                    </div>
                    {selectedEmployee.isActive ? (
                      <button
                        type="submit"
                        className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-70"
                        disabled={loading}
                      >
                        {loading ? 'Processing…' : 'Run Payroll'}
                      </button>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Payroll can only be run for active employees.
                      </p>
                    )}
                  </form>
                ) : (
                  <p className="text-sm text-slate-600">
                    Select an employee to run payroll.
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-3 text-lg font-semibold text-slate-900">
                  Recent Payroll Runs
                </h2>
                {payrollRuns.length > 0 ? (
                  <ul className="flex flex-col gap-3">
                    {payrollRuns.map((run) => (
                      <li
                        key={run.id}
                        className="rounded border border-slate-200 p-3 text-sm"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium text-slate-900">
                              {run.periodStart} → {run.periodEnd}
                            </div>
                            <div className="text-xs text-slate-500">
                              Generated at{' '}
                              {new Date(run.generatedAt).toLocaleString()}
                            </div>
                          </div>
                          <div className="text-right text-sm font-semibold text-slate-900">
                            Net{' '}
                            {run.netPay.toLocaleString(undefined, {
                              maximumFractionDigits: 2,
                            })}{' '}
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-slate-600">
                          <span>
                            Gross{' '}
                            {run.grossPay.toLocaleString(undefined, {
                              maximumFractionDigits: 2,
                            })}
                          </span>
                          <span className="mx-1">•</span>
                          <span>
                            Deductions{' '}
                            {run.deductions
                              .map(
                                (d) =>
                                  `${d.name}: ${d.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
                              )
                              .join(', ')}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-600">
                    No payroll runs found for the selected employee.
                  </p>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
