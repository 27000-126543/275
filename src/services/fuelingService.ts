import FuelingRecord, { FuelType } from '../models/FuelingRecord';
import Rocket from '../models/Rocket';
import Mission from '../models/Mission';
import { generateId } from '../utils/helpers';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';

export interface SafetyZoneCheck {
  personnelCleared: boolean;
  fireSourceControlled: boolean;
  emergencyEquipmentReady: boolean;
}

export interface CalculateFuelingParams {
  missionId: string;
  fuelType: FuelType;
  ambientTemperature: number;
  safetyCheck: SafetyZoneCheck;
  operatorId?: string;
}

const fuelProperties: Record<FuelType, { density: number; flowRate: number; optimalTemp: number; tempTolerance: number }> = {
  liquid_oxygen: { density: 1141, flowRate: 500, optimalTemp: -183, tempTolerance: 5 },
  kerosene: { density: 820, flowRate: 800, optimalTemp: 20, tempTolerance: 10 },
  liquid_hydrogen: { density: 70.85, flowRate: 300, optimalTemp: -253, tempTolerance: 3 },
  hydrazine: { density: 1004, flowRate: 200, optimalTemp: 25, tempTolerance: 15 },
  nitrogen_tetroxide: { density: 1450, flowRate: 250, optimalTemp: 20, tempTolerance: 10 },
};

export const calculateFuelingAmount = (
  rocket: any,
  fuelType: FuelType,
  ambientTemperature: number
): { targetAmount: number; adjustedAmount: number; estimatedDuration: number; warnings: string[] } => {
  const warnings: string[] = [];
  const props = fuelProperties[fuelType];

  const stage = rocket.stages.find((s: any) => s.fuelType === fuelType);
  if (!stage) {
    throw new Error(`火箭没有使用 ${fuelType} 燃料的级`);
  }

  const baseAmount = stage.fuelCapacity;
  let adjustedAmount = baseAmount;

  const tempDiff = Math.abs(ambientTemperature - props.optimalTemp);
  if (tempDiff > props.tempTolerance) {
    const correctionFactor = 1 + (tempDiff * 0.002);
    adjustedAmount = baseAmount * correctionFactor;
    warnings.push(`温度偏离最优值 ${tempDiff.toFixed(1)}℃，加注量已修正 ${((correctionFactor - 1) * 100).toFixed(2)}%`);
  }

  const reserveAmount = baseAmount * 0.03;
  adjustedAmount += reserveAmount;

  const estimatedDuration = Math.round((adjustedAmount / props.flowRate) * 60);

  return {
    targetAmount: Math.round(baseAmount * 100) / 100,
    adjustedAmount: Math.round(adjustedAmount * 100) / 100,
    estimatedDuration,
    warnings,
  };
};

export const validateSafetyZone = (check: SafetyZoneCheck): { passed: boolean; failures: string[] } => {
  const failures: string[] = [];

  if (!check.personnelCleared) {
    failures.push('人员未清场');
  }
  if (!check.fireSourceControlled) {
    failures.push('火源未管控');
  }
  if (!check.emergencyEquipmentReady) {
    failures.push('应急设备未就绪');
  }

  return { passed: failures.length === 0, failures };
};

export const createFuelingPlan = async (params: CalculateFuelingParams): Promise<any> => {
  const { missionId, fuelType, ambientTemperature, safetyCheck, operatorId } = params;

  const mission = await Mission.findById(missionId);
  if (!mission) {
    throw new Error('任务不存在');
  }

  const rocket = await Rocket.findById(mission.rocketId);
  if (!rocket) {
    throw new Error('火箭不存在');
  }

  if (rocket.status !== 'at_launch_site') {
    throw new Error('火箭不在发射场，无法加注');
  }

  const safetyValidation = validateSafetyZone(safetyCheck);
  if (!safetyValidation.passed) {
    const rejectReason = `安全隔离区校验失败: ${safetyValidation.failures.join(', ')}`;

    const rejectedRecord = new FuelingRecord({
      recordCode: `FR-${generateId().substring(0, 8).toUpperCase()}`,
      missionId: new Types.ObjectId(missionId),
      rocketId: rocket._id,
      fuelType,
      targetAmount: 0,
      temperature: ambientTemperature,
      flowRate: 0,
      estimatedDuration: 0,
      safetyZoneCheck: {
        ...safetyCheck,
        passed: false,
      },
      status: 'rejected',
      rejectReason,
      operatorId: operatorId ? new Types.ObjectId(operatorId) : undefined,
    });
    await rejectedRecord.save();

    await createNotification({
      level: 'error',
      title: '加注请求被拒绝',
      message: `任务 ${mission.missionCode} 加注申请被拒绝: ${rejectReason}`,
      source: 'fueling',
      missionId,
      targetRooms: ['command', 'fueling'],
    });

    return {
      success: false,
      rejected: true,
      reason: rejectReason,
      safetyFailures: safetyValidation.failures,
    };
  }

  const fuelingCalc = calculateFuelingAmount(rocket, fuelType, ambientTemperature);
  const props = fuelProperties[fuelType];

  const record = new FuelingRecord({
    recordCode: `FR-${generateId().substring(0, 8).toUpperCase()}`,
    missionId: new Types.ObjectId(missionId),
    rocketId: rocket._id,
    fuelType,
    targetAmount: fuelingCalc.adjustedAmount,
    temperature: ambientTemperature,
    flowRate: props.flowRate,
    estimatedDuration: fuelingCalc.estimatedDuration,
    safetyZoneCheck: {
      ...safetyCheck,
      passed: true,
    },
    status: 'planned',
    operatorId: operatorId ? new Types.ObjectId(operatorId) : undefined,
    remarks: fuelingCalc.warnings.length > 0 ? fuelingCalc.warnings.join('; ') : undefined,
  });

  await record.save();

  await Mission.findByIdAndUpdate(missionId, { status: 'fueling' });

  await createNotification({
    level: 'info',
    title: '加注计划已生成',
    message: `任务 ${mission.missionCode} ${fuelType} 加注计划已生成，预计时长 ${fuelingCalc.estimatedDuration} 分钟`,
    source: 'fueling',
    missionId,
    targetRooms: ['command', 'fueling'],
    data: { warnings: fuelingCalc.warnings },
  });

  return {
    success: true,
    record,
    calculation: fuelingCalc,
    safetyCheck: safetyValidation,
  };
};

export const startFueling = async (recordId: string, supervisorId: string): Promise<any> => {
  const record = await FuelingRecord.findById(recordId);
  if (!record) {
    throw new Error('加注记录不存在');
  }

  if (record.status !== 'planned' && record.status !== 'safety_check') {
    throw new Error('当前状态无法开始加注');
  }

  const updated = await FuelingRecord.findByIdAndUpdate(
    recordId,
    {
      status: 'in_progress',
      startTime: new Date(),
      supervisorId: new Types.ObjectId(supervisorId),
    },
    { new: true }
  );

  const rocket = await Rocket.findById(record.rocketId);
  if (rocket) {
    await Rocket.findByIdAndUpdate(record.rocketId, { status: 'fueling' });
  }

  await createNotification({
    level: 'info',
    title: '加注开始',
    message: `加注任务 ${record.recordCode} 已开始执行`,
    source: 'fueling',
    missionId: record.missionId.toString(),
    targetRooms: ['command', 'fueling'],
  });

  return updated;
};

export const completeFueling = async (recordId: string, actualAmount: number): Promise<any> => {
  const record = await FuelingRecord.findById(recordId);
  if (!record) {
    throw new Error('加注记录不存在');
  }

  const endTime = new Date();
  const actualDuration = record.startTime
    ? Math.round((endTime.getTime() - record.startTime.getTime()) / (1000 * 60))
    : record.estimatedDuration;

  const updated = await FuelingRecord.findByIdAndUpdate(
    recordId,
    {
      status: 'completed',
      actualAmount,
      actualDuration,
      endTime,
    },
    { new: true }
  );

  const rocket = await Rocket.findById(record.rocketId);
  if (rocket) {
    const newFuelLevel = (rocket.currentFuelLevel || 0) + (actualAmount / rocket.totalFuelCapacity) * 100;
    await Rocket.findByIdAndUpdate(record.rocketId, {
      status: 'ready_for_launch',
      currentFuelLevel: Math.min(newFuelLevel, 100),
    });
  }

  const mission = await Mission.findById(record.missionId);
  if (mission) {
    await Mission.findByIdAndUpdate(record.missionId, { status: 'preparation' });
  }

  await createNotification({
    level: 'info',
    title: '加注完成',
    message: `加注任务 ${record.recordCode} 已完成，实际加注 ${actualAmount} 单位`,
    source: 'fueling',
    missionId: record.missionId.toString(),
    targetRooms: ['command', 'fueling'],
  });

  return updated;
};

export const getFuelingRecords = async (filters: any = {}): Promise<any[]> => {
  return FuelingRecord.find(filters)
    .populate('missionId', 'missionCode name')
    .populate('rocketId', 'serialNumber model')
    .populate('operatorId', 'name')
    .populate('supervisorId', 'name')
    .sort({ createdAt: -1 })
    .lean();
};
