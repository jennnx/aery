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
  const authService = new AuthService(c.get('logger'), c.get('env'));
  const [ok, result] = await authService.handleCallback(c);

  if (!ok) {
    throw result;
  }

  return c.json({ ok: true });
});

authRouter.get('/logout', async c => {
  const authService = new AuthService(c.get('logger'), c.get('env'));
  const [ok, result] = await authService.logOut(c);

  if (!ok) {
    throw result;
  }

  return c.redirect(result);
});
