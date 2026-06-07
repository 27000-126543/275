import { Router, Request, Response } from 'express';
import { login, register, getUsers, updateUserStatus } from '../services/authService';
import { auth, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/login', async (req: Request, res: Response) => {
  try {
    const result = await login(req.body);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/register', async (req: Request, res: Response) => {
  try {
    const result = await register(req.body);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/users', auth, async (req: AuthRequest, res: Response) => {
  try {
    const users = await getUsers(req.query);
    res.json({ success: true, data: users });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/users/:id/status', auth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await updateUserStatus(req.params.id, req.body.status);
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/me', auth, async (req: AuthRequest, res: Response) => {
  res.json({ success: true, data: req.user });
});

export default router;
