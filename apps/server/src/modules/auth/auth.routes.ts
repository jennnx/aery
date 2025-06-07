import { AppError } from '$/core/errors';
import { aery } from '$/core/factory';
import { AuthService } from './auth.service';

export const authRouter = aery();

// Routes will be defined here;
authRouter.get('/login', async c => {
  const authService = new AuthService(c.get('logger'), c.get('env'));
  const loginUrl = authService.getLoginUrl(c.req.query('redirect_uri') ?? '');
  return c.redirect(loginUrl);
});

authRouter.get('/callback', async c => {
  const code = c.req.query('code');

  if (!code) {
    throw new AppError('MISSING_CALLBACK_CODE', 'Missing callback code', 400);
  }

  const authService = new AuthService(c.get('logger'), c.get('env'));
  const user = authService.handleCallback(code);
  return c.json(user);
});
