import TransportTask, { ITransportRoute, IFleetAssignment } from '../models/TransportTask';
import Vehicle from '../models/Vehicle';
import Mission from '../models/Mission';
import Rocket from '../models/Rocket';
import User from '../models/User';
import { generateId } from '../utils/helpers';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';

export interface PlanTransportParams {
  missionId: string;
  startPoint: string;
  endPoint: string;
  preferredDepartureTime?: Date;
}

export interface WeatherCondition {
  windSpeed: number;
  visibility: number;
  temperature: number;
  rainfall: boolean;
}

const evaluateWeather = (weather: WeatherCondition): { suitable: boolean; score: number; issues: string[] } => {
  const issues: string[] = [];
  let score = 100;

  if (weather.windSpeed > 15) {
    issues.push(`风速过高: ${weather.windSpeed}m/s`);
    score -= 30;
  } else if (weather.windSpeed > 10) {
    score -= 10;
  }

  if (weather.visibility < 1000) {
    issues.push(`能见度过低: ${weather.visibility}m`);
    score -= 40;
  } else if (weather.visibility < 2000) {
    score -= 15;
  }

  if (weather.rainfall) {
    issues.push('有降雨');
    score -= 25;
  }

  if (weather.temperature < -20 || weather.temperature > 40) {
    issues.push(`温度异常: ${weather.temperature}℃`);
    score -= 20;
  }

  return { suitable: score >= 60, score, issues };
};

const generateRoute = (startPoint: string, endPoint: string): ITransportRoute => {
  const distance = 15 + Math.random() * 10;
  const estimatedDuration = Math.round((distance / 30) * 60);

  return {
    startPoint,
    endPoint,
    distance: Math.round(distance * 10) / 10,
    estimatedDuration,
    waypoints: ['检查点A', '检查点B', '检查点C'],
  };
};

const selectVehicles = async (): Promise<IFleetAssignment[]> => {
  const fleet: IFleetAssignment[] = [];

  const commandVehicle = await Vehicle.findOne({ type: 'command', status: 'available' });
  if (commandVehicle) {
    fleet.push({ vehicleId: commandVehicle._id, role: '指挥车', position: 0 });
  }

  const transporter = await Vehicle.findOne({ type: 'transporter', status: 'available' });
  if (transporter) {
    fleet.push({ vehicleId: transporter._id, role: '火箭运输车', position: 1 });
  }

  const escortVehicles = await Vehicle.find({ type: 'escort', status: 'available' }).limit(2);
  escortVehicles.forEach((v, i) => {
    fleet.push({ vehicleId: v._id, role: '护送车', position: i === 0 ? 2 : 4 });
  });

  const securityVehicles = await Vehicle.find({ type: 'security', status: 'available' }).limit(2);
  securityVehicles.forEach((v, i) => {
    fleet.push({ vehicleId: v._id, role: '警戒车', position: i === 0 ? 3 : 5 });
  });

  const emergencyVehicle = await Vehicle.findOne({ type: 'emergency', status: 'available' });
  if (emergencyVehicle) {
    fleet.push({ vehicleId: emergencyVehicle._id, role: '应急备用车', position: 6 });
  }

  return fleet.sort((a, b) => a.position - b.position);
};

export const planTransportWindow = async (params: PlanTransportParams): Promise<any> => {
  const { missionId, startPoint, endPoint, preferredDepartureTime } = params;

  const mission = await Mission.findById(missionId);
  if (!mission) {
    throw new Error('任务不存在');
  }

  const rocket = await Rocket.findById(mission.rocketId);
  if (!rocket) {
    throw new Error('火箭不存在');
  }

  if (rocket.status !== 'ready_for_transport') {
    throw new Error('火箭状态不允许转运');
  }

  const candidateWindows = [];
  const baseTime = preferredDepartureTime || new Date();

  for (let i = 0; i < 6; i++) {
    const departureTime = new Date(baseTime.getTime() + i * 2 * 60 * 60 * 1000);
    const weather: WeatherCondition = {
      windSpeed: Math.round((5 + Math.random() * 15) * 10) / 10,
      visibility: Math.round(500 + Math.random() * 4500),
      temperature: Math.round((10 + Math.random() * 20) * 10) / 10,
      rainfall: Math.random() > 0.7,
    };

    const weatherEval = evaluateWeather(weather);
    const route = generateRoute(startPoint, endPoint);
    const arrivalTime = new Date(departureTime.getTime() + route.estimatedDuration * 60 * 1000);

    candidateWindows.push({
      departureTime,
      arrivalTime,
      weather,
      weatherEvaluation: weatherEval,
      route,
    });
  }

  const validWindows = candidateWindows
    .filter((w) => w.weatherEvaluation.suitable)
    .sort((a, b) => b.weatherEvaluation.score - a.weatherEvaluation.score);

  if (validWindows.length === 0) {
    await createNotification({
      level: 'warning',
      title: '转运窗口规划失败',
      message: `任务 ${mission.missionCode} 未找到合适的转运窗口，所有候选窗口气象条件不满足`,
      source: 'transport',
      missionId,
      targetRooms: ['command', 'transport'],
    });

    return {
      success: false,
      message: '未找到合适的转运窗口',
      candidateWindows,
    };
  }

  const bestWindow = validWindows[0];
  const fleet = await selectVehicles();

  const availableDrivers = await User.find({ role: 'operator', skills: 'driving', status: 'on_duty' });
  const availableEscorts = await User.find({ role: 'operator', skills: 'escort', status: 'on_duty' }).limit(4);
  const availableSecurity = await User.find({ role: 'operator', skills: 'security', status: 'on_duty' }).limit(4);

  fleet.forEach((f, i) => {
    if (availableDrivers[i]) {
      f.driverId = availableDrivers[i]._id as unknown as Types.ObjectId;
    }
  });

  const task = new TransportTask({
    taskCode: `TT-${generateId().substring(0, 8).toUpperCase()}`,
    missionId: new Types.ObjectId(missionId),
    rocketId: rocket._id,
    route: bestWindow.route,
    plannedDepartureTime: bestWindow.departureTime,
    plannedArrivalTime: bestWindow.arrivalTime,
    weatherCondition: bestWindow.weather,
    fleet,
    status: 'planned',
    escortPersonnel: availableEscorts.map((u) => u._id as Types.ObjectId),
    securityPersonnel: availableSecurity.map((u) => u._id as Types.ObjectId),
    emergencyBackup: true,
  });

  await task.save();

  for (const f of fleet) {
    await Vehicle.findByIdAndUpdate(f.vehicleId, { status: 'in_use' });
  }

  await Rocket.findByIdAndUpdate(rocket._id, { status: 'in_transport' });
  await Mission.findByIdAndUpdate(missionId, { status: 'transport' });

  await createNotification({
    level: 'info',
    title: '转运任务已生成',
    message: `任务 ${mission.missionCode} 转运窗口已规划，出发时间: ${bestWindow.departureTime.toLocaleString()}`,
    source: 'transport',
    missionId,
    targetRooms: ['command', 'transport', 'security'],
    data: { taskId: task._id },
  });

  return {
    success: true,
    task,
    selectedWindow: bestWindow,
    alternativeWindows: validWindows.slice(1, 3),
  };
};

export const getTransportTasks = async (filters: any = {}): Promise<any[]> => {
  return TransportTask.find(filters)
    .populate('missionId', 'missionCode name')
    .populate('rocketId', 'serialNumber model')
    .populate('fleet.vehicleId', 'plateNumber model type')
    .populate('fleet.driverId', 'name role')
    .sort({ createdAt: -1 })
    .lean();
};

export const updateTransportStatus = async (
  taskId: string,
  status: 'in_progress' | 'completed' | 'cancelled',
  actualTime?: Date
): Promise<any> => {
  const task = await TransportTask.findById(taskId);
  if (!task) {
    throw new Error('转运任务不存在');
  }

  const updateData: any = { status };

  if (status === 'in_progress' && !task.actualDepartureTime) {
    updateData.actualDepartureTime = actualTime || new Date();
  }

  if (status === 'completed') {
    updateData.actualArrivalTime = actualTime || new Date();
    for (const f of task.fleet) {
      await Vehicle.findByIdAndUpdate(f.vehicleId, { status: 'available' });
    }
    await Rocket.findByIdAndUpdate(task.rocketId, { 
      status: 'at_launch_site',
      location: '发射工位A',
    });
    const mission = await Mission.findById(task.missionId);
    if (mission) {
      await Mission.findByIdAndUpdate(task.missionId, { status: 'preparation' });
    }
  }

  if (status === 'cancelled') {
    for (const f of task.fleet) {
      await Vehicle.findByIdAndUpdate(f.vehicleId, { status: 'available' });
    }
    await Rocket.findByIdAndUpdate(task.rocketId, { status: 'ready_for_transport' });
  }

  const updated = await TransportTask.findByIdAndUpdate(taskId, updateData, { new: true });

  await createNotification({
    level: status === 'completed' ? 'info' : status === 'cancelled' ? 'warning' : 'info',
    title: `转运任务${status === 'in_progress' ? '开始' : status === 'completed' ? '完成' : '取消'}`,
    message: `转运任务 ${task.taskCode} 状态更新为: ${status}`,
    source: 'transport',
    missionId: task.missionId.toString(),
    targetRooms: ['command', 'transport'],
  });

  return updated;
};
