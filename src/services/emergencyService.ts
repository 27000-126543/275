import TelemetryData from '../models/TelemetryData';
import EmergencyResponse from '../models/EmergencyResponse';
import Mission from '../models/Mission';
import { generateId } from '../utils/helpers';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';

export interface TelemetryInput {
  missionId: string;
  timestamp: Date;
  altitude: number;
  velocity: number;
  acceleration: number;
  attitude: { pitch: number; yaw: number; roll: number };
  position: { latitude: number; longitude: number };
  engineStatus: { stage: number; thrust: number; chamberPressure?: number; temperature?: number }[];
  fuelLevels: { fuelType: string; level: number }[];
}

const thresholds = {
  maxAltitudeDeviation: 0.1,
  maxVelocityDeviation: 0.1,
  maxAttitudeDeviation: 5,
  minThrustRatio: 0.9,
};

const analyzeTelemetry = (telemetry: TelemetryInput): {
  status: 'nominal' | 'abnormal' | 'critical' | 'lost';
  level: 'normal' | 'caution' | 'warning' | 'critical' | 'destruct';
  anomalies: string[];
  predictedImpact?: { latitude: number; longitude: number; timeToImpact?: number };
} => {
  const anomalies: string[] = [];
  let level: 'normal' | 'caution' | 'warning' | 'critical' | 'destruct' = 'normal';
  let status: 'nominal' | 'abnormal' | 'critical' | 'lost' = 'nominal';

  for (const engine of telemetry.engineStatus) {
    const expectedThrust = 100;
    const thrustRatio = engine.thrust / expectedThrust;
    if (thrustRatio < thresholds.minThrustRatio) {
      anomalies.push(`第${engine.stage}级发动机推力不足: ${engine.thrust}%`);
      level = 'warning';
      status = 'abnormal';
    }
    if (thrustRatio < 0.5) {
      level = 'critical';
      status = 'critical';
    }
  }

  const attitudeDeviation = Math.max(
    Math.abs(telemetry.attitude.pitch),
    Math.abs(telemetry.attitude.yaw),
    Math.abs(telemetry.attitude.roll)
  );
  if (attitudeDeviation > thresholds.maxAttitudeDeviation) {
    anomalies.push(`姿态偏差过大: ${attitudeDeviation.toFixed(2)}度`);
    if (attitudeDeviation > 20) {
      level = 'critical';
      status = 'critical';
    } else {
      level = 'warning';
      status = 'abnormal';
    }
  }

  if (telemetry.altitude < 0 && telemetry.timestamp > new Date(Date.now() - 60000)) {
    anomalies.push('飞行轨迹异常，预计坠落');
    level = 'destruct';
    status = 'critical';
  }

  const predictedImpact = level === 'critical' || level === 'destruct'
    ? {
        latitude: telemetry.position.latitude + (Math.random() - 0.5) * 0.5,
        longitude: telemetry.position.longitude + (Math.random() - 0.5) * 0.5,
        timeToImpact: Math.round(60 + Math.random() * 120),
      }
    : undefined;

  return { status, level, anomalies, predictedImpact };
};

export const processTelemetry = async (input: TelemetryInput): Promise<any> => {
  const analysis = analyzeTelemetry(input);

  const telemetryData = new TelemetryData({
    dataCode: `TD-${generateId().substring(0, 8).toUpperCase()}`,
    missionId: new Types.ObjectId(input.missionId),
    timestamp: input.timestamp,
    altitude: input.altitude,
    velocity: input.velocity,
    acceleration: input.acceleration,
    attitude: input.attitude,
    position: input.position,
    engineStatus: input.engineStatus,
    fuelLevels: input.fuelLevels,
    flightStatus: analysis.status,
    emergencyLevel: analysis.level,
    anomalyDetected: analysis.anomalies.length > 0,
    anomalyDescription: analysis.anomalies.join('; '),
    predictedImpactPoint: analysis.predictedImpact,
  });

  await telemetryData.save();

  if (analysis.level !== 'normal') {
    await triggerEmergencyResponse({
      missionId: input.missionId,
      telemetryDataId: telemetryData._id.toString(),
      level: analysis.level,
      anomalies: analysis.anomalies,
      predictedImpact: analysis.predictedImpact,
    });
  }

  return {
    telemetry: telemetryData,
    analysis,
  };
};

const rescueTeams = [
  { unitName: '第一搜救分队', type: 'ground', personnelCount: 12, equipment: ['救护车', '消防车', '起重机'] },
  { unitName: '第二搜救分队', type: 'air', personnelCount: 8, equipment: ['直升机', '救生艇'] },
  { unitName: '医疗救援队', type: 'medical', personnelCount: 15, equipment: ['急救设备', '手术车'] },
];

export const triggerEmergencyResponse = async (params: {
  missionId: string;
  telemetryDataId: string;
  level: 'caution' | 'warning' | 'critical' | 'destruct';
  anomalies: string[];
  predictedImpact?: { latitude: number; longitude: number; timeToImpact?: number };
}): Promise<any> => {
  const { missionId, telemetryDataId, level, anomalies, predictedImpact } = params;

  const mission = await Mission.findById(missionId);
  if (!mission) {
    throw new Error('任务不存在');
  }

  const typeMap: Record<string, string> = {
    caution: '注意告警',
    warning: '警告告警',
    critical: '严重告警',
    destruct: '自毁指令',
  };

  const response = new EmergencyResponse({
    responseCode: `ER-${generateId().substring(0, 8).toUpperCase()}`,
    missionId: new Types.ObjectId(missionId),
    telemetryDataId: new Types.ObjectId(telemetryDataId),
    level,
    type: typeMap[level],
    description: anomalies.join('; '),
    triggerTime: new Date(),
    status: 'pending',
    destructCommandIssued: level === 'destruct',
    destructCommandTime: level === 'destruct' ? new Date() : undefined,
    impactPoint: predictedImpact,
    rescueUnits: rescueTeams.map((team) => ({
      unitId: new Types.ObjectId(),
      unitName: team.unitName,
      type: team.type,
      personnelCount: team.personnelCount,
      equipment: team.equipment,
      dispatched: level === 'critical' || level === 'destruct',
      dispatchTime: level === 'critical' || level === 'destruct' ? new Date() : undefined,
    })),
    evacuationZones: predictedImpact ? ['A区', 'B区'] : [],
  });

  await response.save();

  if (level === 'critical' || level === 'destruct') {
    for (const unit of response.rescueUnits) {
      setTimeout(() => {
        unit.arrivalTime = new Date(Date.now() + 30 * 60 * 1000);
      }, 100);
    }
    await response.save();
  }

  const notificationLevel = level === 'destruct' || level === 'critical' ? 'critical' : level === 'warning' ? 'error' : 'warning';

  await createNotification({
    level: notificationLevel,
    title: `应急响应: ${typeMap[level]}`,
    message: `任务 ${mission.missionCode} 触发${typeMap[level]}: ${anomalies.join(', ')}`,
    source: 'emergency',
    missionId,
    targetRooms: ['command', 'emergency', 'rescue'],
    data: {
      responseId: response._id,
      level,
      predictedImpact,
      rescueUnitsDispatched: response.rescueUnits.filter((u) => u.dispatched).length,
    },
  });

  if (level === 'destruct') {
    await Mission.findByIdAndUpdate(missionId, { status: 'aborted', delayReason: '触发自毁指令' });
  }

  return response;
};

export const getTelemetryByMission = async (missionId: string, limit: number = 100): Promise<any[]> => {
  return TelemetryData.find({ missionId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();
};

export const getEmergencyResponses = async (filters: any = {}): Promise<any[]> => {
  return EmergencyResponse.find(filters)
    .populate('missionId', 'missionCode name')
    .populate('telemetryDataId')
    .sort({ triggerTime: -1 })
    .lean();
};

export const updateEmergencyStatus = async (
  responseId: string,
  status: 'in_progress' | 'completed' | 'cancelled',
  commanderId?: string
): Promise<any> => {
  const updateData: any = { status };
  if (status === 'in_progress') {
    updateData.responseTime = new Date();
    if (commanderId) {
      updateData.commanderId = new Types.ObjectId(commanderId);
    }
  }
  if (status === 'completed') {
    updateData.resolutionTime = new Date();
  }

  return EmergencyResponse.findByIdAndUpdate(responseId, updateData, { new: true });
};
