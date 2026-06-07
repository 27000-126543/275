import { Router, Request, Response } from 'express';
import { planTransportWindow, getTransportTasks, updateTransportStatus } from '../services/transportService';
import { auth, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/plan', auth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await planTransportWindow(req.body);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/', auth, async (req: AuthRequest, res: Response) => {
  try {
    const tasks = await getTransportTasks(req.query);
    res.json({ success: true, data: tasks });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/:id', auth, async (req: AuthRequest, res: Response) => {
  try {
    const tasks = await getTransportTasks({ _id: req.params.id });
    res.json({ success: true, data: tasks[0] || null });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id/status', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { status, actualTime } = req.body;
    const result = await updateTransportStatus(req.params.id, status, actualTime ? new Date(actualTime) : undefined);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
