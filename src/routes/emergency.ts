import { Router, Request, Response } from 'express';
import { processTelemetry, getTelemetryByMission, getEmergencyResponses, updateEmergencyStatus } from '../services/emergencyService';
import { auth, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/telemetry', auth, async (req: AuthRequest, res: Response) => {
  try {
    const data = {
      ...req.body,
      timestamp: req.body.timestamp ? new Date(req.body.timestamp) : new Date(),
    };
    const result = await processTelemetry(data);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/telemetry/mission/:missionId', auth, async (req: AuthRequest, res: Response) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
    const data = await getTelemetryByMission(req.params.missionId, limit);
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/emergency', auth, async (req: AuthRequest, res: Response) => {
  try {
    const data = await getEmergencyResponses(req.query);
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/emergency/:id/status', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { status, commanderId } = req.body;
    const result = await updateEmergencyStatus(req.params.id, status, commanderId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
