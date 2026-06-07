import { Router, Request, Response } from 'express';
import { createFuelingPlan, startFueling, completeFueling, getFuelingRecords } from '../services/fuelingService';
import { auth, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/plan', auth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await createFuelingPlan(req.body);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id/start', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { supervisorId } = req.body;
    const result = await startFueling(req.params.id, supervisorId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id/complete', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { actualAmount } = req.body;
    const result = await completeFueling(req.params.id, actualAmount);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/', auth, async (req: AuthRequest, res: Response) => {
  try {
    const records = await getFuelingRecords(req.query);
    res.json({ success: true, data: records });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/:id', auth, async (req: AuthRequest, res: Response) => {
  try {
    const records = await getFuelingRecords({ _id: req.params.id });
    res.json({ success: true, data: records[0] || null });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
