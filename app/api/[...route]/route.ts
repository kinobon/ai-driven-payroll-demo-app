import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { handle } from 'hono/vercel';
import { z } from 'zod';
import { AuthService } from '@/lib/server/application/auth-service';
import { EmployeeService } from '@/lib/server/application/employee-service';
import { PayrollService } from '@/lib/server/application/payroll-service';
import type { AuthTokenPayload } from '@/lib/server/core/domain';
import { getDb } from '@/lib/server/infrastructure/db/client';
import { DrizzleEmployeeRepository } from '@/lib/server/infrastructure/repositories/employee-repository';
import { DrizzlePayrollRepository } from '@/lib/server/infrastructure/repositories/payroll-repository';
import { DrizzleUserRepository } from '@/lib/server/infrastructure/repositories/user-repository';
import { verifyJwt } from '@/lib/server/security/token';

const db = getDb();
const employeeRepository = new DrizzleEmployeeRepository(db);
const payrollRepository = new DrizzlePayrollRepository(db);
const userRepository = new DrizzleUserRepository(db);

const employeeService = new EmployeeService(employeeRepository);
const payrollService = new PayrollService(
  employeeRepository,
  payrollRepository,
);
const authService = new AuthService(userRepository);

const app = new Hono<{ Variables: { user: AuthTokenPayload } }>().basePath(
  '/api',
);

const authMiddleware = createMiddleware(async (c, next) => {
  const authHeader = c.req.header('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const token = authHeader.slice('Bearer '.length);

  try {
    const payload = await verifyJwt(token);
    c.set('user', payload);
  } catch {
    return c.json({ error: 'Invalid token' }, 401);
  }

  await next();
});

const loginSchema = z.object({
  loginId: z.string().min(1),
  password: z.string().min(1),
});

const payrollRunSchema = z.object({
  periodStart: z.string().min(1),
  periodEnd: z.string().min(1),
});

app.post('/auth/login', async (c) => {
  try {
    const payload = loginSchema.parse(await c.req.json());
    const result = await authService.authenticate(
      payload.loginId,
      payload.password,
    );
    return c.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json(
        { error: 'Invalid payload', details: error.flatten() },
        400,
      );
    }
    return c.json({ error: 'Invalid credentials' }, 401);
  }
});

app.get('/me', authMiddleware, (c) => {
  return c.json({ user: c.var.user });
});

app.get('/employees', authMiddleware, async (c) => {
  const employees = await employeeService.listAll();
  return c.json({ employees });
});

app.get('/employees/:id/payroll', authMiddleware, async (c) => {
  const employeeId = c.req.param('id');
  const runs = await payrollService.listRecentByEmployee(employeeId);
  return c.json({ payrollRuns: runs });
});

app.post('/employees/:id/payroll', authMiddleware, async (c) => {
  const actor = c.var.user;
  if (actor.role !== 'payroll_admin') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const employeeId = c.req.param('id');

  try {
    const payload = payrollRunSchema.parse(await c.req.json());
    const run = await payrollService.runPayroll({ employeeId, ...payload });
    return c.json({ payrollRun: run });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: 'Invalid input' }, 400);
    }
    return c.json({ error: (error as Error).message }, 400);
  }
});

export const GET = handle(app);
export const POST = handle(app);
export const OPTIONS = handle(app);
