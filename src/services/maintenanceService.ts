import MaintenancePlan from '../models/MaintenancePlan';
import Device from '../models/Device';
import User from '../models/User';
import { generateId } from '../utils/helpers';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';

export const createDevice = async (deviceData: any): Promise<any> => {
  const device = new Device({
    ...deviceData,
    deviceCode: deviceData.deviceCode || `DEV-${generateId().substring(0, 8).toUpperCase()}`,
  });
  await device.save();
  return device;
};

export interface GenerateMaintenanceParams {
  category?: string;
  unit?: string;
  lookAheadDays?: number;
}

const skillRequirements: Record<string, string[]> = {
  command: ['electronics', 'software', 'system_integration'],
  tracking: ['radar', 'optics', 'calibration'],
  communication: ['rf_engineering', 'network', 'signal_processing'],
  power: ['electrical', 'battery', 'generator'],
  fueling: ['pneumatics', 'cryogenics', 'valve_maintenance'],
  transport: ['mechanics', 'hydraulics', 'heavy_equipment'],
};

const teamMap: Record<string, string> = {
  command: '指控系统班组',
  tracking: '测控系统班组',
  communication: '通信系统班组',
  power: '能源动力班组',
  fueling: '加注系统班组',
  transport: '转运保障班组',
};

export const generateMaintenancePlans = async (params: GenerateMaintenanceParams = {}): Promise<any> => {
  const { category, unit, lookAheadDays = 7 } = params;

  const filter: any = { status: { $ne: 'decommissioned' } };
  if (category) filter.category = category;
  if (unit) filter.responsibleUnit = unit;

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() + lookAheadDays);

  const devicesNeedingMaintenance = await Device.find({
    ...filter,
    $or: [
      { nextMaintenanceDate: { $lte: cutoffDate } },
      { nextMaintenanceDate: { $exists: false } },
    ],
  });

  const devicesToCheck = await Device.find(filter);
  for (const device of devicesToCheck) {
    if (device.totalOperatingHours !== undefined && device.maintenanceIntervalHours) {
      const threshold = device.maintenanceIntervalHours * 0.8;
      if (device.totalOperatingHours >= threshold && !devicesNeedingMaintenance.find(d => d._id.toString() === device._id.toString())) {
        devicesNeedingMaintenance.push(device);
      }
    }
  }

  const plans = [];

  for (const device of devicesNeedingMaintenance) {
    const requiredSkills = skillRequirements[device.category] || ['general_maintenance'];
    const team = teamMap[device.category] || '综合保障班组';

    const suitableUsers = await User.find({
      status: 'on_duty',
      skills: { $in: requiredSkills },
      team,
    });

    const assignees = suitableUsers.slice(0, 3).map((u) => u._id as Types.ObjectId);

    const estimatedDuration = 120 + Math.floor(Math.random() * 180);
    const startTime = device.nextMaintenanceDate || new Date();
    const endTime = new Date(startTime.getTime() + estimatedDuration * 60 * 1000);

    const plan = new MaintenancePlan({
      planCode: `MP-${generateId().substring(0, 8).toUpperCase()}`,
      deviceId: device._id,
      type: 'preventive',
      title: `${device.name} 定期维护保养`,
      description: `根据设备运行时长和状态，对 ${device.name} (${device.deviceCode}) 进行预防性维护保养`,
      requiredSkills,
      estimatedDuration,
      plannedStartTime: startTime,
      plannedEndTime: endTime,
      status: assignees.length > 0 ? 'assigned' : 'planned',
      assignedTeam: team,
      assigneeIds: assignees,
      partsRequired: [
        { partName: '专用润滑油', quantity: 2 },
        { partName: '清洁套件', quantity: 1 },
      ],
      checklist: generateChecklist(device.category),
    });

    await plan.save();
    plans.push(plan);

    const nextMaintenance = new Date();
    nextMaintenance.setHours(nextMaintenance.getHours() + device.maintenanceIntervalHours);
    await Device.findByIdAndUpdate(device._id, { nextMaintenanceDate: nextMaintenance });

    if (assignees.length > 0) {
      await createNotification({
        level: 'info',
        title: '新维护任务分配',
        message: `${team} 收到新维护任务: ${device.name}，计划开始时间: ${startTime.toLocaleString()}`,
        source: 'maintenance',
        targetRooms: [`team:${team}`, 'maintenance'],
        recipientIds: assignees.map((a) => a.toString()),
        data: { planId: plan._id, deviceCode: device.deviceCode },
      });
    }
  }

  return {
    generated: plans.length,
    devicesChecked: devicesNeedingMaintenance.length,
    plans,
  };
};

const generateChecklist = (category: string) => {
  const baseChecklist = [
    { item: '设备外观检查', completed: false },
    { item: '连接线缆检查', completed: false },
    { item: '清洁除尘', completed: false },
    { item: '功能测试', completed: false },
    { item: '校准验证', completed: false },
    { item: '记录运行参数', completed: false },
    { item: '更新维护台账', completed: false },
  ];

  if (category === 'tracking') {
    baseChecklist.splice(3, 0, { item: '天线系统润滑', completed: false });
  }
  if (category === 'power') {
    baseChecklist.splice(2, 0, { item: '电池电压检测', completed: false });
  }
  if (category === 'fueling') {
    baseChecklist.splice(2, 0, { item: '阀门密封性检查', completed: false });
    baseChecklist.splice(3, 0, { item: '管道压力测试', completed: false });
  }

  return baseChecklist;
};

export const startMaintenance = async (planId: string, operatorId: string): Promise<any> => {
  const plan = await MaintenancePlan.findById(planId);
  if (!plan) {
    throw new Error('维护计划不存在');
  }

  const updated = await MaintenancePlan.findByIdAndUpdate(
    planId,
    {
      status: 'in_progress',
      actualStartTime: new Date(),
    },
    { new: true }
  );

  await Device.findByIdAndUpdate(plan.deviceId, { status: 'maintenance' });

  return updated;
};

export const completeMaintenance = async (
  planId: string,
  operatorId: string,
  notes?: string
): Promise<any> => {
  const plan = await MaintenancePlan.findById(planId);
  if (!plan) {
    throw new Error('维护计划不存在');
  }

  const now = new Date();
  const updated = await MaintenancePlan.findByIdAndUpdate(
    planId,
    {
      status: 'completed',
      actualEndTime: now,
      completedBy: new Types.ObjectId(operatorId),
      notes,
      'checklist.$[].completed': true,
      'checklist.$[].completedBy': new Types.ObjectId(operatorId),
      'checklist.$[].completedAt': now,
    },
    { new: true }
  );

  const device = await Device.findById(plan.deviceId);
  if (device) {
    await Device.findByIdAndUpdate(plan.deviceId, {
      status: 'operational',
      lastMaintenanceDate: now,
    });
  }

  await createNotification({
    level: 'info',
    title: '维护任务完成',
    message: `设备 ${plan.assignedTeam || ''} 维护任务已完成`,
    source: 'maintenance',
    targetRooms: ['maintenance', 'command'],
  });

  return updated;
};

export const getMaintenancePlans = async (filters: any = {}): Promise<any[]> => {
  return MaintenancePlan.find(filters)
    .populate('deviceId', 'deviceCode name category location status')
    .populate('assigneeIds', 'name role')
    .populate('completedBy', 'name')
    .sort({ plannedStartTime: -1 })
    .lean();
};

export const getDevices = async (filters: any = {}): Promise<any[]> => {
  return Device.find(filters).sort({ category: 1, name: 1 }).lean();
};

export const updateDeviceStatus = async (
  deviceId: string,
  status: 'operational' | 'maintenance' | 'fault' | 'decommissioned',
  faultDescription?: string
): Promise<any> => {
  const updateData: any = { status };
  if (status === 'fault') {
    updateData.faultCount = (await Device.findById(deviceId))?.faultCount || 0 + 1;
    updateData.lastFaultDate = new Date();
  }

  const updated = await Device.findByIdAndUpdate(deviceId, updateData, { new: true });

  if (status === 'fault') {
    await createNotification({
      level: 'error',
      title: '设备故障告警',
      message: `设备 ${updated?.name} (${updated?.deviceCode}) 报告故障: ${faultDescription || '未知原因'}`,
      source: 'device',
      targetRooms: ['command', 'maintenance', `team:${updated?.responsibleUnit}`],
    });
  }

  return updated;
};
