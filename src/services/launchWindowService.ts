import LaunchWindow, { IWeatherConstraints, IOrbitConstraints } from '../models/LaunchWindow';
import Mission from '../models/Mission';
import { generateId } from '../utils/helpers';
import { createNotification } from './notificationService';
import { Types } from 'mongoose';

export interface GenerateWindowsParams {
  missionId: string;
  startDate: Date;
  endDate: Date;
  weatherConstraints: IWeatherConstraints;
  orbitConstraints: IOrbitConstraints;
}

export interface WeatherForecast {
  windSpeed: number;
  temperature: number;
  humidity: number;
  cloudCover: number;
  lightningRisk: boolean;
  precipitation: number;
  visibility: number;
}

const generateWeatherForecast = (): WeatherForecast => {
  return {
    windSpeed: Math.round((2 + Math.random() * 18) * 10) / 10,
    temperature: Math.round((-10 + Math.random() * 35) * 10) / 10,
    humidity: Math.round(30 + Math.random() * 60),
    cloudCover: Math.round(Math.random() * 100),
    lightningRisk: Math.random() > 0.85,
    precipitation: Math.round(Math.random() > 0.7 ? Math.random() * 20 : 0),
    visibility: Math.round(1000 + Math.random() * 9000),
  };
};

const checkWeatherConstraints = (
  forecast: WeatherForecast,
  constraints: IWeatherConstraints
): { passed: boolean; score: number; failures: string[] } => {
  const failures: string[] = [];
  let score = 100;

  if (forecast.windSpeed > constraints.maxWindSpeed) {
    failures.push(`风速 ${forecast.windSpeed}m/s 超过限制 ${constraints.maxWindSpeed}m/s`);
    score -= 40;
  } else if (forecast.windSpeed > constraints.maxWindSpeed * 0.7) {
    score -= 10;
  }

  if (!constraints.allowLightning && forecast.lightningRisk) {
    failures.push('存在雷电风险');
    score -= 50;
  }

  if (forecast.precipitation > constraints.maxPrecipitation) {
    failures.push(`降水量 ${forecast.precipitation}mm 超过限制`);
    score -= 30;
  }

  if (forecast.visibility < constraints.visibility) {
    failures.push(`能见度 ${forecast.visibility}m 低于要求 ${constraints.visibility}m`);
    score -= 25;
  }

  if (forecast.cloudCover > 80) {
    score -= 15;
  }

  return { passed: failures.length === 0, score: Math.max(0, score), failures };
};

const checkOrbitConstraints = (
  windowTime: Date,
  constraints: IOrbitConstraints
): { passed: boolean; score: number } => {
  const hour = windowTime.getHours();
  let score = 100;

  if (constraints.localTime) {
    const [targetHour, targetMin] = constraints.localTime.split(':').map(Number);
    const targetMinutes = targetHour * 60 + targetMin;
    const currentMinutes = hour * 60 + windowTime.getMinutes();
    const diff = Math.abs(currentMinutes - targetMinutes);
    if (diff > 120) {
      score -= 30;
    } else if (diff > 60) {
      score -= 15;
    }
  }

  return { passed: score >= 70, score };
};

export const generateLaunchWindows = async (params: GenerateWindowsParams): Promise<any> => {
  const { missionId, startDate, endDate, weatherConstraints, orbitConstraints } = params;

  const mission = await Mission.findById(missionId);
  if (!mission) {
    throw new Error('任务不存在');
  }

  const windows = [];
  const windowDuration = 30;
  const intervalHours = 4;

  let currentTime = new Date(startDate);
  let windowNumber = 1;

  while (currentTime <= endDate) {
    const forecast = generateWeatherForecast();
    const weatherCheck = checkWeatherConstraints(forecast, weatherConstraints);
    const orbitCheck = checkOrbitConstraints(currentTime, orbitConstraints);

    const allPassed = weatherCheck.passed && orbitCheck.passed;
    const totalScore = Math.round((weatherCheck.score + orbitCheck.score) / 2);

    const endTime = new Date(currentTime.getTime() + windowDuration * 60 * 1000);

    const window = new LaunchWindow({
      windowCode: `LW-${generateId().substring(0, 8).toUpperCase()}`,
      missionId: new Types.ObjectId(missionId),
      windowNumber,
      startTime: new Date(currentTime),
      endTime,
      duration: windowDuration,
      weatherForecast: forecast,
      weatherConstraints,
      orbitConstraints,
      weatherPassed: weatherCheck.passed,
      orbitPassed: orbitCheck.passed,
      allConstraintsPassed: allPassed,
      status: 'candidate',
      score: totalScore,
      reason: weatherCheck.failures.join('; '),
    });

    await window.save();
    windows.push(window);
    windowNumber++;
    currentTime = new Date(currentTime.getTime() + intervalHours * 60 * 60 * 1000);
  }

  const validWindows = windows.filter((w) => w.allConstraintsPassed).sort((a, b) => (b.score || 0) - (a.score || 0));
  const failedWindows = windows.filter((w) => !w.allConstraintsPassed);

  if (validWindows.length === 0) {
    const firstThree = failedWindows.slice(0, 3);
    const allFailed = firstThree.length >= 3 && firstThree.every((w) => !w.allConstraintsPassed);

    if (allFailed) {
      const delaySuggestions = generateDelayAlternatives(mission, startDate, endDate);

      await createNotification({
        level: 'critical',
        title: '发射窗口连续不满足约束',
        message: `任务 ${mission.missionCode} 连续3个发射窗口均不满足约束，已触发任务延期评估`,
        source: 'launch-window',
        missionId,
        targetRooms: ['command', 'mission-planning'],
        data: { alternatives: delaySuggestions },
      });

      return {
        success: false,
        message: '连续3个窗口不满足约束，建议延期',
        delayEvaluation: {
          triggered: true,
          failedWindows: firstThree.map((w) => ({
            windowNumber: w.windowNumber,
            startTime: w.startTime,
            reason: w.reason,
          })),
          alternatives: delaySuggestions,
        },
        allWindows: windows,
      };
    }
  }

  if (validWindows.length > 0) {
    await LaunchWindow.findByIdAndUpdate(validWindows[0]._id, { status: 'selected' });

    await createNotification({
      level: 'info',
      title: '发射窗口已生成',
      message: `任务 ${mission.missionCode} 已生成 ${validWindows.length} 个有效发射窗口，推荐窗口: ${validWindows[0].startTime.toLocaleString()}`,
      source: 'launch-window',
      missionId,
      targetRooms: ['command', 'mission-planning'],
    });
  }

  return {
    success: true,
    totalWindows: windows.length,
    validWindowsCount: validWindows.length,
    recommendedWindow: validWindows[0] || null,
    validWindows: validWindows.slice(0, 5),
    allWindows: windows,
  };
};

const generateDelayAlternatives = (mission: any, originalStart: Date, originalEnd: Date) => {
  return [
    {
      type: 'delay_24h',
      description: '推迟24小时',
      newStart: new Date(originalStart.getTime() + 24 * 60 * 60 * 1000),
      newEnd: new Date(originalEnd.getTime() + 24 * 60 * 60 * 1000),
      impact: '燃料损耗约0.5%，人员排班调整',
    },
    {
      type: 'delay_48h',
      description: '推迟48小时',
      newStart: new Date(originalStart.getTime() + 48 * 60 * 60 * 1000),
      newEnd: new Date(originalEnd.getTime() + 48 * 60 * 60 * 1000),
      impact: '燃料损耗约1%，需要重新检查部分设备',
    },
    {
      type: 'change_orbit',
      description: '调整轨道参数',
      orbitAdjustment: '倾角调整±2度',
      impact: '卫星入轨精度略有下降，但发射窗口数量可增加30%',
    },
  ];
};

export const getLaunchWindows = async (missionId: string): Promise<any[]> => {
  return LaunchWindow.find({ missionId })
    .sort({ startTime: 1 })
    .lean();
};

export const selectLaunchWindow = async (windowId: string): Promise<any> => {
  const window = await LaunchWindow.findById(windowId);
  if (!window) {
    throw new Error('发射窗口不存在');
  }

  await LaunchWindow.updateMany(
    { missionId: window.missionId, status: 'selected' },
    { status: 'candidate' }
  );

  const updated = await LaunchWindow.findByIdAndUpdate(
    windowId,
    { status: 'selected' },
    { new: true }
  );

  const mission = await Mission.findById(window.missionId);
  if (mission) {
    await createNotification({
      level: 'info',
      title: '发射窗口已选定',
      message: `任务 ${mission.missionCode} 发射窗口已选定: ${window.startTime.toLocaleString()}`,
      source: 'launch-window',
      missionId: window.missionId.toString(),
      targetRooms: ['command', 'mission-planning'],
    });
  }

  return updated;
};
