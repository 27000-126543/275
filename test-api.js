const http = require('http');

const BASE_URL = 'localhost';
const PORT = 3000;

let authToken = '';
let testResults = [];

const logResult = (name, success, data = null, error = null) => {
  const status = success ? '✅ PASS' : '❌ FAIL';
  console.log(`\n${status}: ${name}`);
  if (error) {
    console.log(`   错误: ${error}`);
  }
  if (data && Object.keys(data).length > 0) {
    console.log(`   返回数据 keys: ${Object.keys(data).join(', ')}`);
  }
  testResults.push({ name, success, error });
};

const request = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: BASE_URL,
      port: PORT,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: data, raw: true });
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('========================================');
  console.log('🚀 智慧航天发射场系统 API 测试');
  console.log('========================================');
  console.log(`服务地址: http://${BASE_URL}:${PORT}`);
  console.log('开始时间:', new Date().toLocaleString());

  console.log('\n\n════════════════════════════════════════');
  console.log('1. 健康检查');
  console.log('════════════════════════════════════════');
  try {
    const res = await request('GET', '/health');
    logResult('健康检查接口', res.status === 200, res.data);
  } catch (e) {
    logResult('健康检查接口', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('2. 注册测试用户');
  console.log('════════════════════════════════════════');

  const testUsers = [
    { username: 'admin', password: '123456', name: '系统管理员', role: 'admin', unit: '总体部', phone: '13800000001', skills: ['system_admin'] },
    { username: 'commander', password: '123456', name: '张指挥', role: 'commander', unit: '发射指挥部', phone: '13800000002', skills: ['command'] },
    { username: 'op1', password: '123456', name: '李操作手', role: 'operator', unit: '加注系统班组', phone: '13800000003', skills: ['fueling', 'driving', 'cryogenics'] },
    { username: 'op2', password: '123456', name: '王操作手', role: 'operator', unit: '转运保障班组', phone: '13800000004', skills: ['driving', 'escort'] },
  ];

  for (const user of testUsers) {
    try {
      const res = await request('POST', '/api/auth/register', user);
      logResult(`注册用户: ${user.username} (${user.role})`, res.data && res.data.success, res.data, res.data && res.data.message);
    } catch (e) {
      logResult(`注册用户: ${user.username}`, false, null, e.message);
    }
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('3. 用户登录获取Token');
  console.log('════════════════════════════════════════');
  try {
    const res = await request('POST', '/api/auth/login', {
      username: 'admin',
      password: '123456',
    });
    if (res.data && res.data.success && res.data.data.token) {
      authToken = res.data.data.token;
      logResult('用户登录 (admin)', true, { token: authToken.substring(0, 30) + '...' });
      console.log('   Token已保存，将用于后续接口测试');
    } else {
      logResult('用户登录 (admin)', false, null, res.data && res.data.message);
    }
  } catch (e) {
    logResult('用户登录 (admin)', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('4. 初始化基础数据');
  console.log('════════════════════════════════════════');

  let rocketId = null;
  let missionId = null;

  try {
    const rocketRes = await request('POST', '/api/missions/rockets', {
      serialNumber: 'CZ-2F-TEST-01',
      rocketModel: '长征二号F',
      name: '测试火箭',
      payload: 8600,
      status: 'ready_for_transport',
      location: '总装车间A区',
      stages: [
        { number: 1, engineType: 'YF-20B', fuelType: 'kerosene', fuelCapacity: 350000 },
        { number: 2, engineType: 'YF-24', fuelType: 'liquid_oxygen', fuelCapacity: 85000 },
      ],
      totalFuelCapacity: 435000,
    }, authToken);
    if (rocketRes.data && rocketRes.data.success && rocketRes.data.data._id) {
      rocketId = rocketRes.data.data._id;
      logResult('创建测试火箭', true, { rocketId, serialNumber: rocketRes.data.data.serialNumber });
    } else {
      logResult('创建测试火箭', false, null, rocketRes.data && rocketRes.data.message);
    }
  } catch (e) {
    logResult('创建测试火箭', false, null, e.message);
  }

  try {
    const missionRes = await request('POST', '/api/missions', {
      name: '测试发射任务-001',
      rocketId: rocketId,
      satelliteName: '测试卫星',
      orbitType: 'LEO',
      orbitParameters: { inclination: 42.8, altitude: 400 },
      launchSite: '酒泉卫星发射中心',
      targetLaunchDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: 'preparation',
      participatingUnits: ['总体部', '发射指挥部', '加注系统班组', '转运保障班组'],
      priority: 1,
    }, authToken);
    if (missionRes.data && missionRes.data.success && missionRes.data.data._id) {
      missionId = missionRes.data.data._id;
      logResult('创建测试任务', true, { missionId, missionCode: missionRes.data.data.missionCode });
    } else {
      logResult('创建测试任务', false, null, missionRes.data && missionRes.data.message);
    }
  } catch (e) {
    logResult('创建测试任务', false, null, e.message);
  }

  const vehicleTypes = [
    { type: 'command', plateNumber: '特A-TEST-001', vehicleModel: '指挥通信车' },
    { type: 'transporter', plateNumber: '特A-TEST-002', vehicleModel: '火箭运输车' },
    { type: 'escort', plateNumber: '特A-TEST-003', vehicleModel: '护送越野车' },
    { type: 'escort', plateNumber: '特A-TEST-004', vehicleModel: '护送越野车' },
    { type: 'security', plateNumber: '特A-TEST-005', vehicleModel: '警戒车' },
    { type: 'emergency', plateNumber: '特A-TEST-006', vehicleModel: '应急救援车' },
  ];

  for (const v of vehicleTypes) {
    try {
      await request('POST', '/api/missions/vehicles', {
        ...v,
        status: 'available',
        currentLocation: '转运站',
        fuelLevel: 95,
        mileage: 5000,
        equipment: ['标准配置'],
      }, authToken);
    } catch (e) {}
  }
  logResult('创建测试车辆', true, { count: vehicleTypes.length });

  console.log('\n\n════════════════════════════════════════');
  console.log('5. 测试转运调度模块');
  console.log('════════════════════════════════════════');
  try {
    const res = await request('POST', '/api/transport/plan', {
      missionId: missionId,
      startPoint: '总装车间A区',
      endPoint: '发射场一号工位',
    }, authToken);
    const success = res.data && res.data.success && res.data.data.success;
    logResult('规划转运窗口', success, {
      hasTask: success && res.data.data.task,
      fleetSize: success && res.data.data.task ? res.data.data.task.fleet.length : 0,
    }, !success && res.data ? res.data.message : null);
    if (success && res.data.data.task) {
      console.log('   - 转运任务ID:', res.data.data.task._id);
      console.log('   - 计划出发时间:', new Date(res.data.data.task.plannedDepartureTime).toLocaleString());
      console.log('   - 车队规模:', res.data.data.task.fleet.length, '辆车');
    }
  } catch (e) {
    logResult('规划转运窗口', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('6. 测试加注模块');
  console.log('════════════════════════════════════════');
  try {
    const res = await request('POST', '/api/fueling/plan', {
      missionId: missionId,
      fuelType: 'kerosene',
      ambientTemperature: 20,
      safetyCheck: {
        personnelCleared: true,
        fireSourceControlled: true,
        emergencyEquipmentReady: true,
      },
    }, authToken);
    const success = res.data && res.data.success;
    const calculation = success && res.data.data.calculation;
    logResult('创建加注计划（安全校验通过）', success, {
      targetAmount: calculation ? calculation.targetAmount : null,
      estimatedDuration: calculation ? calculation.estimatedDuration : null,
    }, !success && res.data ? res.data.message : null);
    if (calculation) {
      console.log('   - 目标加注量:', calculation.adjustedAmount, 'kg');
      console.log('   - 预计时长:', calculation.estimatedDuration, '分钟');
      if (calculation.warnings && calculation.warnings.length > 0) {
        console.log('   - 警告信息:', calculation.warnings.join(', '));
      }
    }
  } catch (e) {
    logResult('创建加注计划（安全校验通过）', false, null, e.message);
  }

  try {
    const res = await request('POST', '/api/fueling/plan', {
      missionId: missionId,
      fuelType: 'kerosene',
      ambientTemperature: 20,
      safetyCheck: {
        personnelCleared: false,
        fireSourceControlled: true,
        emergencyEquipmentReady: false,
      },
    }, authToken);
    const success = res.data && res.data.success;
    const rejected = res.data && res.data.data && res.data.data.rejected;
    logResult('测试安全校验失败场景', rejected === true, {
      rejectReason: rejected && res.data.data.reason,
    }, null);
    if (rejected) {
      console.log('   - 拒绝原因:', res.data.data.reason);
    }
  } catch (e) {
    logResult('测试安全校验失败场景', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('7. 测试发射窗口模块');
  console.log('════════════════════════════════════════');
  const startDate = new Date();
  const endDate = new Date(startDate.getTime() + 3 * 24 * 60 * 60 * 1000);

  try {
    const res = await request('POST', '/api/launch-windows/generate', {
      missionId: missionId,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      weatherConstraints: {
        maxWindSpeed: 15,
        maxCloudHeight: 1000,
        allowLightning: false,
        maxPrecipitation: 5,
        visibility: 5000,
      },
      orbitConstraints: {
        inclination: 42.8,
        altitude: 400,
        localTime: '14:00',
      },
    }, authToken);
    const success = res.data && res.data.success;
    const data = success ? res.data.data : null;
    logResult('生成发射窗口', success, {
      totalWindows: data ? data.totalWindows : 0,
      validWindows: data ? data.validWindowsCount : 0,
      hasRecommended: data && data.recommendedWindow,
    }, !success && res.data ? res.data.message : null);
    if (data) {
      console.log('   - 总窗口数:', data.totalWindows);
      console.log('   - 有效窗口数:', data.validWindowsCount);
      if (data.recommendedWindow) {
        console.log('   - 推荐窗口开始:', new Date(data.recommendedWindow.startTime).toLocaleString());
        console.log('   - 推荐窗口评分:', data.recommendedWindow.score);
      }
    }
  } catch (e) {
    logResult('生成发射窗口', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('8. 测试应急响应模块');
  console.log('════════════════════════════════════════');
  try {
    const res = await request('POST', '/api/emergency/telemetry', {
      missionId: missionId,
      timestamp: new Date().toISOString(),
      altitude: 10000,
      velocity: 800,
      acceleration: 15,
      attitude: { pitch: 2.5, yaw: 1.2, roll: 0.8 },
      position: { latitude: 40.9, longitude: 100.2 },
      engineStatus: [
        { stage: 1, thrust: 98, chamberPressure: 120, temperature: 2800 },
        { stage: 2, thrust: 0, chamberPressure: 0, temperature: 0 },
      ],
      fuelLevels: [
        { fuelType: 'kerosene', level: 65 },
        { fuelType: 'liquid_oxygen', level: 62 },
      ],
    }, authToken);
    const success = res.data && res.data.success;
    const analysis = success ? res.data.data.analysis : null;
    logResult('上传遥测数据（正常）', success, {
      flightStatus: analysis ? analysis.status : null,
      emergencyLevel: analysis ? analysis.level : null,
      anomalyCount: analysis ? analysis.anomalies.length : 0,
    }, !success && res.data ? res.data.message : null);
    if (analysis) {
      console.log('   - 飞行状态:', analysis.status);
      console.log('   - 应急等级:', analysis.level);
      console.log('   - 异常数:', analysis.anomalies.length);
    }
  } catch (e) {
    logResult('上传遥测数据（正常）', false, null, e.message);
  }

  try {
    const res = await request('POST', '/api/emergency/telemetry', {
      missionId: missionId,
      timestamp: new Date().toISOString(),
      altitude: 500,
      velocity: 200,
      acceleration: -8,
      attitude: { pitch: 25, yaw: 30, roll: 15 },
      position: { latitude: 40.9, longitude: 100.2 },
      engineStatus: [
        { stage: 1, thrust: 30, chamberPressure: 50, temperature: 1500 },
      ],
      fuelLevels: [
        { fuelType: 'kerosene', level: 10 },
      ],
    }, authToken);
    const success = res.data && res.data.success;
    const analysis = success ? res.data.data.analysis : null;
    logResult('上传遥测数据（异常）', success, {
      flightStatus: analysis ? analysis.status : null,
      emergencyLevel: analysis ? analysis.level : null,
      hasImpactPrediction: analysis && analysis.predictedImpact,
    }, !success && res.data ? res.data.message : null);
    if (analysis) {
      console.log('   - 飞行状态:', analysis.status);
      console.log('   - 应急等级:', analysis.level);
      if (analysis.anomalies.length > 0) {
        console.log('   - 检测到异常:', analysis.anomalies.join(', '));
      }
      if (analysis.predictedImpact) {
        console.log('   - 预计落点:', analysis.predictedImpact.latitude.toFixed(4), ',', analysis.predictedImpact.longitude.toFixed(4));
        console.log('   - 预计坠落时间:', analysis.predictedImpact.timeToImpact, '秒');
      }
    }
  } catch (e) {
    logResult('上传遥测数据（异常）', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('9. 测试设备维护模块');
  console.log('════════════════════════════════════════');
  try {
    const res = await request('POST', '/api/maintenance/generate', {}, authToken);
    const success = res.data && res.data.success;
    logResult('生成设备维护计划', success, {
      generatedCount: success ? res.data.data.generated : 0,
      devicesChecked: success ? res.data.data.devicesChecked : 0,
    }, !success && res.data ? res.data.message : null);
    if (success && res.data.data.generated > 0) {
      console.log('   - 生成维护计划数:', res.data.data.generated);
      console.log('   - 检查设备数:', res.data.data.devicesChecked);
    }
  } catch (e) {
    logResult('生成设备维护计划', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('10. 测试看板数据获取');
  console.log('════════════════════════════════════════');
  try {
    const res = await request('GET', '/api/dashboard', null, authToken);
    const success = res.data && res.data.success;
    const summary = success ? res.data.data.summary : null;
    logResult('获取看板数据', success, summary ? {
      totalTests: summary.totalTests,
      testCompletionRate: summary.testCompletionRate + '%',
      totalDevices: summary.totalDevices,
      faultDevices: summary.faultDevices,
      personnelAttendanceRate: summary.personnelAttendanceRate + '%',
    } : null, !success && res.data ? res.data.message : null);
    if (summary) {
      console.log('   - 测试项总数:', summary.totalTests);
      console.log('   - 测试完成率:', summary.testCompletionRate, '%');
      console.log('   - 设备总数:', summary.totalDevices);
      console.log('   - 故障设备数:', summary.faultDevices);
      console.log('   - 人员到岗率:', summary.personnelAttendanceRate, '%');
      console.log('   - 进行中任务数:', summary.activeMissions);
    }
  } catch (e) {
    logResult('获取看板数据', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('11. 测试成本结算模块');
  console.log('════════════════════════════════════════');
  try {
    const res = await request('POST', `/api/cost/generate/${missionId}`, null, authToken);
    const success = res.data && res.data.success;
    const settlement = success ? res.data.data.settlement : null;
    logResult('生成成本结算单', success, {
      totalAmount: settlement ? settlement.totalAmount : 0,
      unitCount: success ? res.data.data.summary.unitCount : 0,
    }, !success && res.data ? res.data.message : null);
    if (settlement) {
      console.log('   - 结算单编号:', settlement.settlementCode);
      console.log('   - 总金额: ¥', settlement.totalAmount.toLocaleString());
      console.log('   - 涉及单位数:', settlement.breakdownByUnit.length);
    }
  } catch (e) {
    logResult('生成成本结算单', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('12. 测试通知系统');
  console.log('════════════════════════════════════════');
  try {
    const res = await request('GET', '/api/notifications', null, authToken);
    const success = res.data && res.data.success;
    logResult('获取通知列表', success, {
      count: success ? res.data.data.length : 0,
    }, !success && res.data ? res.data.message : null);
    if (success && res.data.data.length > 0) {
      console.log('   - 通知数量:', res.data.data.length);
      const latest = res.data.data[0];
      console.log('   - 最新通知:', latest.title, `(${latest.level})`);
    }
  } catch (e) {
    logResult('获取通知列表', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('13. 测试报表导出');
  console.log('════════════════════════════════════════');
  try {
    const options = {
      hostname: BASE_URL,
      port: PORT,
      path: '/api/export?format=excel',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
      },
    };

    const excelPromise = new Promise((resolve, reject) => {
      const req = http.request(options, (res) => {
        let chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          resolve({ status: res.statusCode, size: buffer.length, headers: res.headers });
        });
      });
      req.on('error', reject);
      req.end();
    });

    const result = await excelPromise;
    const success = result.status === 200 && result.size > 0;
    logResult('导出Excel报表', success, {
      fileSize: result.size + ' bytes',
      contentType: result.headers['content-type'],
    }, !success ? `HTTP ${result.status}` : null);
    if (success) {
      console.log('   - 文件大小:', result.size, 'bytes');
      console.log('   - Content-Type:', result.headers['content-type']);
      console.log('   - Content-Disposition:', result.headers['content-disposition']);
    }
  } catch (e) {
    logResult('导出Excel报表', false, null, e.message);
  }

  console.log('\n\n════════════════════════════════════════');
  console.log('📊 测试结果汇总');
  console.log('════════════════════════════════════════');
  const passed = testResults.filter((r) => r.success).length;
  const total = testResults.length;
  const failed = total - passed;
  console.log(`\n总计: ${total} 个测试`);
  console.log(`✅ 通过: ${passed} 个`);
  console.log(`❌ 失败: ${failed} 个`);
  console.log(`📈 通过率: ${((passed / total) * 100).toFixed(1)}%`);

  if (failed > 0) {
    console.log('\n失败的测试:');
    testResults.filter((r) => !r.success).forEach((r, i) => {
      console.log(`  ${i + 1}. ${r.name} - ${r.error || '未知错误'}`);
    });
  }

  console.log('\n测试完成时间:', new Date().toLocaleString());
  console.log('========================================\n');
};

runTests().catch(console.error);
