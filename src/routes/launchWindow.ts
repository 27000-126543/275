import { Router, Request, Response } from 'express';
import { generateLaunchWindows, getLaunchWindows, selectLaunchWindow } from '../services/launchWindowService';
import { auth, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/generate', auth, async (req: AuthRequest, res: Response) => {
  try {
    const params = {
      ...req.body,
      startDate: new Date(req.body.startDate),
      endDate: new Date(req.body.endDate),
    };
    const result = await generateLaunchWindows(params);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/mission/:missionId', auth, async (req: AuthRequest, res: Response) => {
  try {
    const windows = await getLaunchWindows(req.params.missionId);
    res.json({ success: true, data: windows });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id/select', auth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await selectLaunchWindow(req.params.id);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
