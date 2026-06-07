import { Router, Request, Response } from 'express';
import {
  generateMaintenancePlans,
  startMaintenance,
  completeMaintenance,
  getMaintenancePlans,
  getDevices,
  updateDeviceStatus,
  createDevice,
} from '../services/maintenanceService';
import { auth, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/generate', auth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await generateMaintenancePlans(req.body);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/plans', auth, async (req: AuthRequest, res: Response) => {
  try {
    const plans = await getMaintenancePlans(req.query);
    res.json({ success: true, data: plans });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/plans/:id/start', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { operatorId } = req.body;
    const result = await startMaintenance(req.params.id, operatorId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/plans/:id/complete', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { operatorId, notes } = req.body;
    const result = await completeMaintenance(req.params.id, operatorId, notes);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/devices', auth, async (req: AuthRequest, res: Response) => {
  try {
    const devices = await getDevices(req.query);
    res.json({ success: true, data: devices });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/devices', auth, async (req: AuthRequest, res: Response) => {
  try {
    const device = await createDevice(req.body);
    res.json({ success: true, data: device });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/devices/:id/status', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { status, faultDescription } = req.body;
    const result = await updateDeviceStatus(req.params.id, status, faultDescription);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
