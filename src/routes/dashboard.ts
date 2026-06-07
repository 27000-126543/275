import { Router, Request, Response } from 'express';
import { getDashboardData, exportReport, getTestItems, createTestItem, updateTestItem } from '../services/dashboardService';
import { getNotificationsByUser, markNotificationRead } from '../services/notificationService';
import { auth, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/dashboard', auth, async (req: AuthRequest, res: Response) => {
  try {
    const params: any = {};
    if (req.query.missionId) params.missionId = req.query.missionId as string;
    if (req.query.startDate) params.startDate = new Date(req.query.startDate as string);
    if (req.query.endDate) params.endDate = new Date(req.query.endDate as string);

    const data = await getDashboardData(params);
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/export', auth, async (req: AuthRequest, res: Response) => {
  try {
    const params: any = {
      format: (req.query.format as string) || 'excel',
      type: (req.query.type as string) || 'summary',
    };
    if (req.query.missionId) params.missionId = req.query.missionId as string;
    if (req.query.startDate) params.startDate = new Date(req.query.startDate as string);
    if (req.query.endDate) params.endDate = new Date(req.query.endDate as string);

    const buffer = await exportReport(params);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="report_${Date.now()}.xlsx"`);
    res.send(buffer);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/tests', auth, async (req: AuthRequest, res: Response) => {
  try {
    const items = await getTestItems(req.query);
    res.json({ success: true, data: items });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/tests', auth, async (req: AuthRequest, res: Response) => {
  try {
    const item = await createTestItem(req.body);
    res.json({ success: true, data: item });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/tests/:id', auth, async (req: AuthRequest, res: Response) => {
  try {
    const item = await updateTestItem(req.params.id, req.body);
    res.json({ success: true, data: item });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get('/notifications', auth, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: '未授权' });
      return;
    }
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const notifications = await getNotificationsByUser(req.user.id, limit);
    res.json({ success: true, data: notifications });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/notifications/:id/read', auth, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: '未授权' });
      return;
    }
    await markNotificationRead(req.params.id, req.user.id);
    res.json({ success: true, message: '已标记为已读' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;
