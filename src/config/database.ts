import mongoose from 'mongoose';
import { config } from './index';

export const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log('✅ MongoDB connected successfully (local)');
    console.log('🗄️  数据库:', config.mongodbUri);
  } catch (error) {
    console.error('❌ MongoDB连接失败，请确保MongoDB服务已启动');
    console.error('❌ 连接地址:', config.mongodbUri);
    console.error('❌ 错误详情:', error);
    process.exit(1);
  }
};

export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    console.log('✅ MongoDB disconnected');
  } catch (error) {
    console.error('❌ Error disconnecting MongoDB:', error);
  }
};
