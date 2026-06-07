import { Router, Request, Response } from 'express';
import Mission from '../models/Mission';
import Rocket from '../models/Rocket';
import Vehicle from '../models/Vehicle';
import { auth, AuthRequest } from '../middleware/auth';
import { createNotification } from '../services/notificationService';

const router = Router();

router.get('/', auth, async (req: AuthRequest, res: Response) => {
  try {
    const missions = await Mission.find(req.query)
      .populate('rocketId', 'serialNumber model status')
      .populate('commander', 'name role')
      .populate('operators', 'name role')
      .populate('testItems')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: missions });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/:id', auth, async (req: AuthRequest, res: Response) => {
  try {
    const mission = await Mission.findById(req.params.id)
      .populate('rocketId')
      .populate('commander', 'name role')
      .populate('operators', 'name role')
      .populate('testItems')
      .lean();
    res.json({ success: true, data: mission });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/', auth, async (req: AuthRequest, res: Response) => {
  try {
    const mission = new Mission({
      ...req.body,
      missionCode: `M-${Date.now().toString(36).toUpperCase()}`,
    });
    await mission.save();

    await createNotification({
      level: 'info',
      title: '新任务创建',
      message: `新任务 ${mission.missionCode} - ${mission.name} 已创建`,
      source: 'mission',
      missionId: mission._id.toString(),
      targetRooms: ['command', 'mission-planning'],
    });

    res.json({ success: true, data: mission });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id', auth, async (req: AuthRequest, res: Response) => {
  try {
    const mission = await Mission.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: mission });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id/status', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { status, reason } = req.body;
    const updateData: any = { status };
    if (reason) updateData.delayReason = reason;

    const mission = await Mission.findByIdAndUpdate(req.params.id, updateData, { new: true });

    if (mission) {
      await createNotification({
        level: status === 'aborted' ? 'critical' : 'warning',
        title: '任务状态更新',
        message: `任务 ${mission.missionCode} 状态更新为: ${status}`,
        source: 'mission',
        missionId: mission._id.toString(),
        targetRooms: ['command', 'mission-planning'],
      });
    }

    res.json({ success: true, data: mission });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/rockets/all', auth, async (req: AuthRequest, res: Response) => {
  try {
    const rockets = await Rocket.find(req.query).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: rockets });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/rockets', auth, async (req: AuthRequest, res: Response) => {
  try {
    const rocket = new Rocket(req.body);
    await rocket.save();
    res.json({ success: true, data: rocket });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/vehicles/all', auth, async (req: AuthRequest, res: Response) => {
  try {
    const vehicles = await Vehicle.find(req.query)
      .populate('driver', 'name role')
      .sort({ type: 1, plateNumber: 1 })
      .lean();
    res.json({ success: true, data: vehicles });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/vehicles', auth, async (req: AuthRequest, res: Response) => {
  try {
    const vehicle = new Vehicle(req.body);
    await vehicle.save();
    res.json({ success: true, data: vehicle });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
