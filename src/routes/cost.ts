import { Router, Request, Response } from 'express';
import { generateCostSettlement, getCostSettlements, confirmSettlement, reconcileSettlement } from '../services/costService';
import { auth, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/generate/:missionId', auth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await generateCostSettlement(req.params.missionId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/', auth, async (req: AuthRequest, res: Response) => {
  try {
    const settlements = await getCostSettlements(req.query);
    res.json({ success: true, data: settlements });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/:id', auth, async (req: AuthRequest, res: Response) => {
  try {
    const settlements = await getCostSettlements({ _id: req.params.id });
    res.json({ success: true, data: settlements[0] || null });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id/confirm', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { confirmerId } = req.body;
    const result = await confirmSettlement(req.params.id, confirmerId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id/reconcile', auth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await reconcileSettlement(req.params.id);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
