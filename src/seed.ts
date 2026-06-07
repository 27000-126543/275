import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './config/database';

import User from './models/User';
import Rocket from './models/Rocket';
import Mission from './models/Mission';
import Vehicle from './models/Vehicle';
import Device from './models/Device';
import TestItem from './models/TestItem';

const seedData = async () => {
  try {
    await connectDB();

    await User.deleteMany({});
    await Rocket.deleteMany({});
    await Mission.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
    await TestItem.deleteMany({});

    console.log('🗑️  旧数据已清除');

    const hashedPassword = await bcrypt.hash('123456', 10);

    const users = await User.insertMany([
      {
        username: 'admin',
        password: hashedPassword,
        name: '系统管理员',
        role: 'admin',
        unit: '总体部',
        phone: '13800000001',
        email: 'admin@space.com',
        skills: ['system_admin', 'software'],
        status: 'on_duty',
      },
      {
        username: 'commander',
        password: hashedPassword,
        name: '张指挥',
        role: 'commander',
        unit: '发射指挥部',
        phone: '13800000002',
        skills: ['command', 'mission_planning'],
        status: 'on_duty',
      },
      {
        username: 'op1',
        password: hashedPassword,
        name: '李操作手',
        role: 'operator',
        unit: '加注系统班组',
        team: '加注系统班组',
        phone: '13800000003',
        skills: ['fueling', 'driving', 'cryogenics'],
        status: 'on_duty',
      },
      {
        username: 'op2',
        password: hashedPassword,
        name: '王操作手',
        role: 'operator',
        unit: '转运保障班组',
        team: '转运保障班组',
        phone: '13800000004',
        skills: ['driving', 'escort', 'mechanics'],
        status: 'on_duty',
      },
      {
        username: 'maint1',
        password: hashedPassword,
        name: '赵维护',
        role: 'maintainer',
        unit: '设备保障部',
        team: '测控系统班组',
        phone: '13800000005',
        skills: ['electronics', 'radar', 'calibration'],
        status: 'on_duty',
      },
      {
        username: 'tl1',
        password: hashedPassword,
        name: '孙组长',
        role: 'team_leader',
        unit: '指控系统班组',
        team: '指控系统班组',
        phone: '13800000006',
        skills: ['command', 'electronics', 'software'],
        status: 'on_duty',
      },
    ]);
    console.log(`✅ 用户数据已创建: ${users.length} 条`);

    const rockets = await Rocket.insertMany([
      {
        serialNumber: 'CZ-2F-01',
        rocketModel: '长征二号F',
        name: '神箭',
        payload: 8600,
        status: 'ready_for_transport',
        location: '总装车间A区',
        stages: [
          { number: 1, engineType: 'YF-20B', fuelType: 'kerosene', fuelCapacity: 350000 },
          { number: 2, engineType: 'YF-24', fuelType: 'liquid_oxygen', fuelCapacity: 85000 },
        ],
        totalFuelCapacity: 435000,
        currentFuelLevel: 0,
      },
      {
        serialNumber: 'CZ-5B-03',
        rocketModel: '长征五号B',
        name: '胖五',
        payload: 25000,
        status: 'in_assembly',
        location: '总装车间B区',
        stages: [
          { number: 1, engineType: 'YF-100', fuelType: 'kerosene', fuelCapacity: 520000 },
          { number: 2, engineType: 'YF-77', fuelType: 'liquid_hydrogen', fuelCapacity: 180000 },
        ],
        totalFuelCapacity: 700000,
        currentFuelLevel: 0,
      },
    ]);
    console.log(`✅ 火箭数据已创建: ${rockets.length} 条`);

    const commander = users.find((u) => u.role === 'commander');
    const operators = users.filter((u) => u.role === 'operator');

    const missions = await Mission.insertMany([
      {
        missionCode: 'M-2024-001',
        name: '神舟二十号载人飞行任务',
        rocketId: rockets[0]._id,
        satelliteName: '神舟二十号',
        orbitType: 'LEO',
        orbitParameters: { inclination: 42.8, altitude: 400 },
        launchSite: '酒泉卫星发射中心',
        targetLaunchDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status: 'preparation',
        commander: commander?._id,
        operators: operators.map((o) => o._id),
        participatingUnits: ['总体部', '发射指挥部', '加注系统班组', '转运保障班组', '测控系统班组'],
        priority: 1,
      },
    ]);
    console.log(`✅ 任务数据已创建: ${missions.length} 条`);

    const vehicles = await Vehicle.insertMany([
      { plateNumber: '特A-00001', type: 'command', vehicleModel: '指挥通信车', status: 'available', currentLocation: '转运站', fuelLevel: 95, mileage: 5000, equipment: ['通信系统', '指挥终端'] },
      { plateNumber: '特A-00002', type: 'transporter', vehicleModel: '火箭运输车', status: 'available', currentLocation: '总装车间', fuelLevel: 90, mileage: 12000, equipment: ['固定装置', '温控系统'] },
      { plateNumber: '特A-00003', type: 'escort', vehicleModel: '护送越野车', status: 'available', currentLocation: '转运站', fuelLevel: 100, mileage: 8000, equipment: ['警灯', '通信设备'] },
      { plateNumber: '特A-00004', type: 'escort', vehicleModel: '护送越野车', status: 'available', currentLocation: '转运站', fuelLevel: 98, mileage: 7500, equipment: ['警灯', '通信设备'] },
      { plateNumber: '特A-00005', type: 'security', vehicleModel: '警戒车', status: 'available', currentLocation: '发射场入口', fuelLevel: 85, mileage: 10000, equipment: ['监控设备', '安保装备'] },
      { plateNumber: '特A-00006', type: 'security', vehicleModel: '警戒车', status: 'available', currentLocation: '发射场入口', fuelLevel: 88, mileage: 9500, equipment: ['监控设备', '安保装备'] },
      { plateNumber: '特A-00007', type: 'emergency', vehicleModel: '应急救援车', status: 'available', currentLocation: '应急中心', fuelLevel: 100, mileage: 3000, equipment: ['消防设备', '医疗急救', '起重机'] },
    ]);
    console.log(`✅ 车辆数据已创建: ${vehicles.length} 条`);

    const devices = await Device.insertMany([
      { deviceCode: 'DEV-CMD-001', name: '指控中心主计算机', category: 'command', deviceModel: '浪潮NF5280M6', serialNumber: 'CMD-2024-001', location: '指控中心机房', status: 'operational', installationDate: new Date('2023-01-15'), totalOperatingHours: 5000, maintenanceIntervalHours: 2000, responsibleUnit: '指控系统班组', faultCount: 0 },
      { deviceCode: 'DEV-TRK-001', name: '跟踪雷达1号', category: 'tracking', deviceModel: 'YLC-8B', serialNumber: 'TRK-2024-001', location: '测控站A', status: 'operational', installationDate: new Date('2022-06-20'), totalOperatingHours: 8000, maintenanceIntervalHours: 1500, responsibleUnit: '测控系统班组', faultCount: 1, lastFaultDate: new Date('2024-02-10') },
      { deviceCode: 'DEV-TRK-002', name: '光学跟踪系统', category: 'tracking', deviceModel: '光电经纬仪', serialNumber: 'TRK-2024-002', location: '测控站B', status: 'operational', installationDate: new Date('2023-03-10'), totalOperatingHours: 3500, maintenanceIntervalHours: 1200, responsibleUnit: '测控系统班组', faultCount: 0 },
      { deviceCode: 'DEV-COM-001', name: '主通信基站', category: 'communication', deviceModel: '华为5G基站', serialNumber: 'COM-2024-001', location: '通信塔1号', status: 'operational', installationDate: new Date('2023-05-01'), totalOperatingHours: 6000, maintenanceIntervalHours: 3000, responsibleUnit: '通信系统班组', faultCount: 0 },
      { deviceCode: 'DEV-PWR-001', name: '主发电机组', category: 'power', deviceModel: '康明斯柴油发电机', serialNumber: 'PWR-2024-001', location: '能源站', status: 'operational', installationDate: new Date('2021-11-15'), totalOperatingHours: 10000, maintenanceIntervalHours: 500, responsibleUnit: '能源动力班组', faultCount: 2, lastFaultDate: new Date('2024-01-05') },
      { deviceCode: 'DEV-FUL-001', name: '加注泵组A', category: 'fueling', deviceModel: '低温加注泵', serialNumber: 'FUL-2024-001', location: '加注站', status: 'operational', installationDate: new Date('2022-09-01'), totalOperatingHours: 1500, maintenanceIntervalHours: 800, responsibleUnit: '加注系统班组', faultCount: 0 },
    ]);
    console.log(`✅ 设备数据已创建: ${devices.length} 条`);

    const testCategories = ['电气系统', '控制系统', '动力系统', '通信系统', '测控系统', '应急系统'];
    const testItems = [];
    for (let i = 0; i < 15; i++) {
      const statuses: any = ['pending', 'passed', 'in_progress', 'passed', 'passed', 'failed'];
      testItems.push({
        testCode: `TI-TEST-${String(i + 1).padStart(3, '0')}`,
        missionId: missions[0]._id,
        name: `${testCategories[i % testCategories.length]}测试 ${i + 1}`,
        category: testCategories[i % testCategories.length],
        description: `${testCategories[i % testCategories.length]}综合性能测试`,
        estimatedDuration: 60 + Math.floor(Math.random() * 120),
        status: statuses[i % statuses.length],
        testProcedure: ['检查设备连接', '执行测试程序', '记录测试数据', '分析结果'],
        acceptanceCriteria: '所有指标在允许范围内',
        operatorId: operators[i % operators.length]._id,
      });
    }
    await TestItem.insertMany(testItems);
    console.log(`✅ 测试项数据已创建: ${testItems.length} 条`);

    console.log('\n🎉 种子数据初始化完成!');
    console.log('\n📝 测试账号:');
    console.log('   管理员: admin / 123456');
    console.log('   指挥:   commander / 123456');
    console.log('   操作手: op1 / 123456');

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('❌ 种子数据初始化失败:', error);
    process.exit(1);
  }
};

seedData();
