import TestItem from '../models/TestItem';
import Device from '../models/Device';
import User from '../models/User';
import Mission from '../models/Mission';
import MaintenancePlan from '../models/MaintenancePlan';
import * as ExcelJS from 'exceljs';

export interface DashboardParams {
  missionId?: string;
  startDate?: Date;
  endDate?: Date;
}

export const getDashboardData = async (params: DashboardParams = {}): Promise<any> => {
  const { missionId, startDate, endDate } = params;

  const testFilter: any = {};
  if (missionId) testFilter.missionId = missionId;
  if (startDate) testFilter.createdAt = { $gte: startDate };
  if (endDate) testFilter.createdAt = { ...testFilter.createdAt, $lte: endDate };

  const testItems = await TestItem.find(testFilter);
  const totalTests = testItems.length;
  const completedTests = testItems.filter((t) => t.status === 'passed').length;
  const failedTests = testItems.filter((t) => t.status === 'failed').length;
  const inProgressTests = testItems.filter((t) => t.status === 'in_progress').length;
  const testCompletionRate = totalTests > 0 ? Math.round((completedTests / totalTests) * 100) : 0;

  const deviceFilter: any = {};
  const devices = await Device.find(deviceFilter);
  const totalDevices = devices.length;
  const operationalDevices = devices.filter((d) => d.status === 'operational').length;
  const maintenanceDevices = devices.filter((d) => d.status === 'maintenance').length;
  const faultDevices = devices.filter((d) => d.status === 'fault').length;
  const totalFaults = devices.reduce((sum, d) => sum + (d.faultCount || 0), 0);

  const maintenanceFilter: any = {};
  if (startDate) maintenanceFilter.createdAt = { $gte: startDate };
  if (endDate) maintenanceFilter.createdAt = { ...maintenanceFilter.createdAt, $lte: endDate };
  const maintenances = await MaintenancePlan.find(maintenanceFilter);
  const completedMaintenances = maintenances.filter((m) => m.status === 'completed').length;
  const pendingMaintenances = maintenances.filter((m) => m.status === 'planned' || m.status === 'assigned').length;

  const users = await User.find({});
  const totalPersonnel = users.length;
  const onDutyPersonnel = users.filter((u) => u.status === 'on_duty').length;
  const personnelAttendanceRate = totalPersonnel > 0 ? Math.round((onDutyPersonnel / totalPersonnel) * 100) : 0;

  const missionFilter: any = {};
  if (startDate) missionFilter.createdAt = { $gte: startDate };
  if (endDate) missionFilter.createdAt = { ...missionFilter.createdAt, $lte: endDate };
  const missions = await Mission.find(missionFilter);
  const completedMissions = missions.filter((m) => m.status === 'completed').length;
  const activeMissions = missions.filter(
    (m) => !['completed', 'aborted', 'planning'].includes(m.status)
  ).length;

  const testsByCategory: Record<string, any> = {};
  for (const test of testItems) {
    if (!testsByCategory[test.category]) {
      testsByCategory[test.category] = { total: 0, completed: 0, failed: 0 };
    }
    testsByCategory[test.category].total++;
    if (test.status === 'passed') testsByCategory[test.category].completed++;
    if (test.status === 'failed') testsByCategory[test.category].failed++;
  }

  const devicesByCategory: Record<string, any> = {};
  for (const device of devices) {
    if (!devicesByCategory[device.category]) {
      devicesByCategory[device.category] = { total: 0, operational: 0, fault: 0 };
    }
    devicesByCategory[device.category].total++;
    if (device.status === 'operational') devicesByCategory[device.category].operational++;
    if (device.status === 'fault') devicesByCategory[device.category].fault++;
  }

  return {
    summary: {
      totalTests,
      completedTests,
      failedTests,
      inProgressTests,
      testCompletionRate,
      totalDevices,
      operationalDevices,
      maintenanceDevices,
      faultDevices,
      totalFaults,
      totalPersonnel,
      onDutyPersonnel,
      personnelAttendanceRate,
      totalMissions: missions.length,
      completedMissions,
      activeMissions,
      completedMaintenances,
      pendingMaintenances,
    },
    testsByCategory,
    devicesByCategory,
    recentActivity: {
      testItems: testItems.slice(0, 10),
      maintenances: maintenances.slice(0, 5),
    },
    timestamp: new Date(),
  };
};

export const exportReport = async (
  params: DashboardParams & { format: 'excel' | 'csv'; type: string }
): Promise<Buffer> => {
  const dashboard = await getDashboardData(params);

  if (params.format === 'excel') {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = '智慧航天发射场系统';
    workbook.created = new Date();

    const summarySheet = workbook.addWorksheet('总体概览');
    summarySheet.columns = [
      { header: '指标', key: 'metric', width: 30 },
      { header: '数值', key: 'value', width: 20 },
      { header: '说明', key: 'note', width: 40 },
    ];

    const summaryData = [
      { metric: '测试项总数', value: dashboard.summary.totalTests, note: '' },
      { metric: '已完成测试', value: dashboard.summary.completedTests, note: '' },
      { metric: '测试完成率', value: `${dashboard.summary.testCompletionRate}%`, note: '' },
      { metric: '设备总数', value: dashboard.summary.totalDevices, note: '' },
      { metric: '运行中设备', value: dashboard.summary.operationalDevices, note: '' },
      { metric: '故障设备数', value: dashboard.summary.faultDevices, note: '' },
      { metric: '累计故障次数', value: dashboard.summary.totalFaults, note: '' },
      { metric: '人员总数', value: dashboard.summary.totalPersonnel, note: '' },
      { metric: '在岗人数', value: dashboard.summary.onDutyPersonnel, note: '' },
      { metric: '人员到岗率', value: `${dashboard.summary.personnelAttendanceRate}%`, note: '' },
      { metric: '任务总数', value: dashboard.summary.totalMissions, note: '' },
      { metric: '已完成任务', value: dashboard.summary.completedMissions, note: '' },
      { metric: '进行中任务', value: dashboard.summary.activeMissions, note: '' },
    ];

    summarySheet.addRows(summaryData);
    summarySheet.getRow(1).font = { bold: true };

    const testSheet = workbook.addWorksheet('测试进度');
    testSheet.columns = [
      { header: '测试类别', key: 'category', width: 25 },
      { header: '总数', key: 'total', width: 15 },
      { header: '已完成', key: 'completed', width: 15 },
      { header: '失败', key: 'failed', width: 15 },
      { header: '完成率', key: 'rate', width: 15 },
    ];

    for (const [category, data] of Object.entries(dashboard.testsByCategory)) {
      const d = data as any;
      testSheet.addRow({
        category,
        total: d.total,
        completed: d.completed,
        failed: d.failed,
        rate: d.total > 0 ? `${Math.round((d.completed / d.total) * 100)}%` : '0%',
      });
    }
    testSheet.getRow(1).font = { bold: true };

    const deviceSheet = workbook.addWorksheet('设备状态');
    deviceSheet.columns = [
      { header: '设备类别', key: 'category', width: 25 },
      { header: '总数', key: 'total', width: 15 },
      { header: '运行中', key: 'operational', width: 15 },
      { header: '故障', key: 'fault', width: 15 },
    ];

    for (const [category, data] of Object.entries(dashboard.devicesByCategory)) {
      const d = data as any;
      deviceSheet.addRow({
        category,
        total: d.total,
        operational: d.operational,
        fault: d.fault,
      });
    }
    deviceSheet.getRow(1).font = { bold: true };

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer as unknown as ArrayBuffer);
  }

  return Buffer.from('');
};

export const getTestItems = async (filters: any = {}): Promise<any[]> => {
  return TestItem.find(filters)
    .populate('missionId', 'missionCode name')
    .populate('operatorId', 'name')
    .sort({ createdAt: -1 })
    .lean();
};

export const createTestItem = async (data: any): Promise<any> => {
  const test = new TestItem({
    testCode: `TI-${Date.now().toString(36).toUpperCase()}`,
    ...data,
  });
  return test.save();
};

export const updateTestItem = async (id: string, data: any): Promise<any> => {
  return TestItem.findByIdAndUpdate(id, data, { new: true });
};
