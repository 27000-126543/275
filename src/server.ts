import { server } from './app';
import { connectDB } from './config/database';
import { config } from './config';

const startServer = async () => {
  try {
    await connectDB();

    server.listen(config.port, () => {
      console.log(`
🚀 智慧航天发射场全流程任务调度与资源保障系统
================================================
📡 服务运行在: http://localhost:${config.port}
📊 健康检查:   http://localhost:${config.port}/health
🗄️  数据库:     ${config.mongodbUri}
📅 启动时间:   ${new Date().toLocaleString()}
================================================
      `);
    });
  } catch (error) {
    console.error('❌ 启动失败:', error);
    process.exit(1);
  }
};

startServer();

process.on('unhandledRejection', (err: any) => {
  console.error('未处理的Promise拒绝:', err);
  server.close(() => process.exit(1));
});

process.on('SIGINT', () => {
  console.log('\n正在关闭服务器...');
  server.close(() => {
    console.log('服务器已关闭');
    process.exit(0);
  });
});
