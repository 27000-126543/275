import CostSettlement from '../models/CostSettlement';
import Mission from '../models/Mission';
import FuelingRecord from '../models/FuelingRecord';
import TransportTask from '../models/TransportTask';
import MaintenancePlan from '../models/MaintenancePlan';
import User from '../models/User';
import { generateId } from '../utils/helpers';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';

const costRates = {
  labor: {
    commander: 500,
    operator: 200,
    team_leader: 300,
    maintainer: 250,
    admin: 180,
  },
  fuel: {
    liquid_oxygen: 80,
    kerosene: 60,
    liquid_hydrogen: 350,
    hydrazine: 1200,
    nitrogen_tetroxide: 800,
  },
  equipmentDepreciation: {
    command: 0.0005,
    tracking: 0.0008,
    communication: 0.0004,
    power: 0.0003,
    fueling: 0.001,
    transport: 0.0006,
  },
  vehicleHourly: {
    transporter: 800,
    escort: 300,
    security: 250,
    emergency: 500,
    command: 400,
  },
};

export const generateCostSettlement = async (missionId: string): Promise<any> => {
  const mission = await Mission.findById(missionId);
  if (!mission) {
    throw new Error('任务不存在');
  }

  const costItems: any[] = [];
  let totalAmount = 0;

  const fuelingRecords = await FuelingRecord.find({ missionId, status: 'completed' });
  for (const record of fuelingRecords) {
    const unitPrice = costRates.fuel[record.fuelType as keyof typeof costRates.fuel] || 100;
    const quantity = record.actualAmount || record.targetAmount;
    const itemTotal = quantity * unitPrice;
    totalAmount += itemTotal;

    costItems.push({
      category: 'fuel',
      description: `${record.fuelType} 燃料费用`,
      unit: 'kg',
      quantity,
      unitPrice,
      totalAmount: itemTotal,
      responsibleUnit: '加注系统班组',
    });
  }

  const transportTasks = await TransportTask.find({ missionId, status: 'completed' });
  for (const task of transportTasks) {
    const duration = task.actualArrivalTime && task.actualDepartureTime
      ? Math.ceil((task.actualArrivalTime.getTime() - task.actualDepartureTime.getTime()) / (1000 * 60 * 60))
      : Math.ceil(task.route.estimatedDuration / 60);

    for (const fleet of task.fleet) {
      const vehicleType = (fleet as any).vehicleId?.type || (fleet as any).type || 'transporter';
      const hourlyRate = costRates.vehicleHourly[vehicleType as keyof typeof costRates.vehicleHourly] || 300;
      const itemTotal = duration * hourlyRate;
      totalAmount += itemTotal;

      costItems.push({
        category: 'service',
        description: `${fleet.role} 使用费用 (${duration}小时)`,
        unit: '小时',
        quantity: duration,
        unitPrice: hourlyRate,
        totalAmount: itemTotal,
        responsibleUnit: '转运保障班组',
      });
    }
  }

  const personnel = [mission.commander, ...mission.operators].filter(Boolean);
  const uniquePersonnel = [...new Set(personnel.map(p => p?.toString()))];
  const users = await User.find({ _id: { $in: uniquePersonnel } });

  const taskDays = mission.actualLaunchTime && mission.createdAt
    ? Math.max(1, Math.ceil((mission.actualLaunchTime.getTime() - mission.createdAt.getTime()) / (1000 * 60 * 60 * 24)))
    : 3;

  for (const user of users) {
    const dailyRate = costRates.labor[user.role as keyof typeof costRates.labor] || 200;
    const itemTotal = taskDays * dailyRate;
    totalAmount += itemTotal;

    costItems.push({
      category: 'labor',
      description: `${user.name} (${user.role}) 人工费用`,
      unit: '天',
      quantity: taskDays,
      unitPrice: dailyRate,
      totalAmount: itemTotal,
      responsibleUnit: user.unit || '总体部',
    });
  }

  const maintenancePlans = await MaintenancePlan.find({ status: 'completed' });
  const maintenanceForMission = maintenancePlans.slice(0, 5);
  for (const plan of maintenanceForMission) {
    const hours = plan.actualEndTime && plan.actualStartTime
      ? Math.ceil((plan.actualEndTime.getTime() - plan.actualStartTime.getTime()) / (1000 * 60 * 60))
      : Math.ceil(plan.estimatedDuration / 60);

    const deviceCategory = (plan as any).deviceId?.category || 'command';
    const depreciationRate = costRates.equipmentDepreciation[deviceCategory as keyof typeof costRates.equipmentDepreciation] || 0.0005;
    const baseEquipmentValue = 1000000;
    const depreciation = baseEquipmentValue * depreciationRate * hours;
    totalAmount += depreciation;

    costItems.push({
      category: 'equipment_depreciation',
      description: `${(plan as any).deviceId?.name || plan.title} 设备折旧`,
      unit: '小时',
      quantity: hours,
      unitPrice: Math.round(depreciation / hours),
      totalAmount: Math.round(depreciation),
      responsibleUnit: plan.assignedTeam || '设备保障部',
    });
  }

  const breakdownByUnit: any[] = [];
  const unitMap: Record<string, any> = {};

  for (const item of costItems) {
    if (!unitMap[item.responsibleUnit]) {
      unitMap[item.responsibleUnit] = {
        unit: item.responsibleUnit,
        laborCost: 0,
        fuelCost: 0,
        equipmentDepreciation: 0,
        materialCost: 0,
        serviceCost: 0,
        otherCost: 0,
        subtotal: 0,
      };
    }

    const categoryField = item.category === 'labor' ? 'laborCost'
      : item.category === 'fuel' ? 'fuelCost'
      : item.category === 'equipment_depreciation' ? 'equipmentDepreciation'
      : item.category === 'service' ? 'serviceCost'
      : item.category === 'material' ? 'materialCost'
      : 'otherCost';

    unitMap[item.responsibleUnit][categoryField] += item.totalAmount;
    unitMap[item.responsibleUnit].subtotal += item.totalAmount;
  }

  for (const unit of Object.values(unitMap)) {
    breakdownByUnit.push(unit);
  }

  const settlement = new CostSettlement({
    settlementCode: `CS-${generateId().substring(0, 8).toUpperCase()}`,
    missionId: new Types.ObjectId(missionId),
    missionName: mission.name,
    totalAmount: Math.round(totalAmount * 100) / 100,
    costItems,
    breakdownByUnit,
    status: 'pending',
    generatedAt: new Date(),
  });

  await settlement.save();

  await Mission.findByIdAndUpdate(missionId, { status: 'completed' });

  await createNotification({
    level: 'info',
    title: '成本结算已生成',
    message: `任务 ${mission.missionCode} 成本结算已生成，总金额: ¥${settlement.totalAmount.toLocaleString()}`,
    source: 'cost',
    missionId,
    targetRooms: ['command', 'finance', 'admin'],
    data: { settlementId: settlement._id },
  });

  return {
    settlement,
    summary: {
      totalAmount: settlement.totalAmount,
      unitCount: breakdownByUnit.length,
      itemCount: costItems.length,
    },
  };
};

export const getCostSettlements = async (filters: any = {}): Promise<any[]> => {
  return CostSettlement.find(filters)
    .populate('missionId', 'missionCode name status')
    .populate('confirmedBy', 'name')
    .sort({ createdAt: -1 })
    .lean();
};

export const confirmSettlement = async (
  settlementId: string,
  confirmerId: string
): Promise<any> => {
  const settlement = await CostSettlement.findById(settlementId);
  if (!settlement) {
    throw new Error('结算单不存在');
  }

  return CostSettlement.findByIdAndUpdate(
    settlementId,
    {
      status: 'confirmed',
      confirmedBy: new Types.ObjectId(confirmerId),
      confirmedAt: new Date(),
    },
    { new: true }
  );
};

export const reconcileSettlement = async (settlementId: string): Promise<any> => {
  return CostSettlement.findByIdAndUpdate(
    settlementId,
    {
      status: 'reconciled',
      reconciledAt: new Date(),
    },
    { new: true }
  );
};
